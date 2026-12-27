import {createServer} from 'node:https'
import {readFileSync,writeFileSync} from 'node:fs'
import {randomUUID,timingSafeEqual} from 'node:crypto'
import {resolve,dirname,join} from 'node:path'
import {estimate,validate,make,catalog} from '../web/model.js'
import {toPascal} from '../web/pascal.js'
const env=process.env,token=readFileSync(env.MCP_TOKEN_FILE,'utf8').trim()
if(token.length<40)throw Error('Use at least 32 random bytes')
const path=resolve(env.MCP_PROJECT),port=Number(env.MCP_PORT||8443)
const secret=Buffer.from('Bearer '+token)
const tool=(name,description,props={})=>({name,description,inputSchema:{type:'object',properties:props,required:Object.keys(props),additionalProperties:false}})
const number={type:'number'}
const tools=[tool('design_read','Read selected design'),tool('design_cost','Compute net quantities and costs'),tool('design_pascal','Export scene graph'),tool('design_add_copy','Add a standalone object and save a NEW copy beside the selected file. Coordinates in metres.',{kind:{type:'string',enum:Object.keys(catalog).filter(k=>!['door','window'].includes(k))},x:number,z:number,width:number,level:{type:'integer'}}),tool('design_quote_copy','Set unit price and waste in a NEW copy.',{id:{type:'string'},price:number,waste:number})]
function run(name,a){
 const p=validate(JSON.parse(readFileSync(path,'utf8')))
 if(name==='design_read')return p
 if(name==='design_cost')return estimate(p).map(({o,...row})=>({...row,id:o.id}))
 if(name==='design_pascal')return toPascal(p)
 if(name==='design_add_copy'){
  if(!tools[3].inputSchema.properties.kind.enum.includes(a.kind)||!Number.isInteger(a.level))throw Error()
  p.items.push(make(a.kind,a.x,a.z,a.level-1,{w:a.width}))
 }else if(name==='design_quote_copy'){
  const o=p.items.find(o=>o.id===a.id);if(!o)throw Error()
  o.price=a.price;o.waste=a.waste
 }else throw Error()
 const file='copy-'+randomUUID()+'.json'
 writeFileSync(join(dirname(path),file),JSON.stringify(validate(p)),{flag:'wx',mode:0o600})
 return {file}
}
let requests=0
setInterval(()=>requests=0,60000).unref()
createServer({cert:readFileSync(env.MCP_CERT),key:readFileSync(env.MCP_KEY),minVersion:'TLSv1.2'},async(req,res)=>{
 function send(code,obj){res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(obj===undefined?'':JSON.stringify(obj))}
 if(req.url!=='/mcp'||req.headers.origin)return send(403)
 const actual=Buffer.from(req.headers.authorization||'')
 if(secret.length!==actual.length||!timingSafeEqual(secret,actual))return send(401)
 if(req.method!=='POST')return send(405)
 if(++requests>60)return send(429)
 let id=null
 try{
  let chunks=[],size=0
  for await(const buf of req){if((size+=buf.length)>65536)return send(413);chunks.push(buf)}
  const m=JSON.parse(Buffer.concat(chunks).toString())
  id=m.id
  if(m.jsonrpc!=='2.0')return send(400)
  if(id===undefined)return send(202)
  const reply=result=>send(200,{jsonrpc:'2.0',id,result})
  if(m.method==='initialize')return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'DJALKA Design',version:'1.0'}})
  if(m.method==='ping')return reply({})
  if(m.method==='tools/list')return reply({tools})
  if(m.method==='tools/call')return reply({content:[{type:'text',text:JSON.stringify(run(m.params.name,m.params.arguments||{}))}]})
  return send(200,{jsonrpc:'2.0',id,error:{code:-32601,message:'Unsupported method'}})
 }catch{return send(200,{jsonrpc:'2.0',id,error:{code:-32602,message:'Invalid operation or project'}})}
}).listen(port,'127.0.0.1',()=>console.log('Ready on loopback'))
