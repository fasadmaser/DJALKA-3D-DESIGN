import {catalog,validate,point,rad,hole,make,uid} from './web/model.js'
import {SiteNode as Site} from './node_modules/@pascal-app/core/dist/schema/nodes/site.js'
import {BuildingNode as Building} from './node_modules/@pascal-app/core/dist/schema/nodes/building.js'
import {LevelNode as Level} from './node_modules/@pascal-app/core/dist/schema/nodes/level.js'
import {WallNode as Wall} from './node_modules/@pascal-app/core/dist/schema/nodes/wall.js'
import {WindowNode as Window} from './node_modules/@pascal-app/core/dist/schema/nodes/window.js'
import {DoorNode as Door} from './node_modules/@pascal-app/core/dist/schema/nodes/door.js'
import {RoofNode as Roof} from './node_modules/@pascal-app/core/dist/schema/nodes/roof.js'
import {RoofSegmentNode as RoofSegment} from './node_modules/@pascal-app/core/dist/schema/nodes/roof-segment.js'
import {SlabNode as Slab} from './node_modules/@pascal-app/core/dist/schema/nodes/slab.js'
import {FenceNode as Fence} from './node_modules/@pascal-app/core/dist/schema/nodes/fence.js'
import {FenceGateNode as FenceGate} from './node_modules/@pascal-app/core/dist/schema/nodes/fence-feature.js'
export function toPascal(p){
 validate(p)
 const nodes={}
 function put(schema,parent,props={}){
  const n=schema.parse({...props,parentId:parent?.id??null})
  nodes[n.id]=n
  if(parent)parent.children.push(n.id)
  return n
 }
 const root=put(Site,null,{name:p.name,metadata:{djalka:p}})
 const b=put(Building,root,{name:p.name})
 for(let i=0;i<p.levels;i++){
  const l=put(Level,b,{level:i,height:3,name:'Этаж '+(i+1)})
  for(const o of p.items.filter(a=>a.l===i&&!hole(a))){
   const data={name:catalog[o.k][0],metadata:{djalkaId:o.id,finish:o.mat},height:o.h,start:point(o,-o.w/2),end:point(o,o.w/2),thickness:o.d}
   if(o.k==='wall'){
    const wall=put(Wall,l,data)
    for(const c of p.items.filter(c=>c.parent===o.id))put(c.k==='door'?Door:Window,wall,{wallId:wall.id,width:c.w,height:c.h,position:[c.x+o.w/2,c.y+c.h/2,0],metadata:{djalkaId:c.id}})
   }else if(o.k==='roof'){
    const roof=put(Roof,l,{position:[o.x,o.y,o.z],rotation:-rad(o),metadata:data.metadata})
    put(RoofSegment,roof,{width:o.w,depth:o.d,wallHeight:0,roofType:'gable',pitch:Math.atan2(2*o.h,o.d)*180/Math.PI,overhang:0})
   }else if(o.k==='fence'||o.k==='gate'){
    const f=put(Fence,l,data)
    if(o.k==='gate')put(FenceGate,f,{center:o.w/2,width:o.w})
   }else if(o.k==='floor'||o.k==='yard'){
    put(Slab,l,{...data,elevation:o.y,polygon:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>point(o,x*o.w/2,z*o.d/2))})
   }
  }
 }
 return {nodes,rootNodeIds:[root.id]}
}
export function fromPascal(input){
 const g=input.graph??input
 if(!g.nodes||!Array.isArray(g.rootNodeIds))throw Error('Неизвестный формат')
 const nodes=Object.values(g.nodes)
 if(nodes.length>2500)throw Error('Слишком большая сцена')
 const root=g.nodes[g.rootNodeIds[0]],base=root?.metadata?.djalka
 const p=base?validate(structuredClone(base)):{name:'Pascal',items:[],levels:1,format:'DJALKA-1'}
 const levels=nodes.filter(n=>n.type==='level').sort((a,b)=>a.level-b.level)
 if(!levels.length)throw Error('Нет этажей')
 p.levels=levels.length
 const old=p.items
 p.items=old.filter(o=>!['wall','door','window','fence','gate','floor','yard','roof'].includes(o.k)&&o.l<p.levels)
 for(const n of nodes){
  const l=levels.findIndex(level=>level.id===n.parentId)
  if(l<0)continue
  const get=m=>old.find(o=>o.id===m.metadata?.djalkaId)
  const prev=get(n)
  if(['wall','fence'].includes(n.type)){
   const [x,z]=n.start,[u,v]=n.end
   const o=make(n.type,0,0,l,{...prev,l,x:(x+u)/2,z:(z+v)/2,r:Math.atan2(v-z,u-x)*180/Math.PI,w:Math.hypot(u-x,v-z),h:n.height??prev?.h??3,d:n.thickness??prev?.d??.2})
   p.items.push(o)
   for(const c of nodes.filter(v=>v.parentId===n.id&&['door','window'].includes(v.type))){
    p.items.push(make(c.type,0,0,l,{...get(c),l,x:c.position[0]-o.w/2,y:Math.max(0,c.position[1]-c.height/2),w:c.width,h:c.height,parent:o.id}))
   }
  }else if(n.type==='slab'&&n.polygon?.length===4){
   const [a,b,c,d]=n.polygon,dx=b[0]-a[0],dz=b[1]-a[1]
   p.items.push(make('floor',0,0,l,{...prev,l,x:(a[0]+c[0])/2,z:(a[1]+c[1])/2,w:Math.hypot(dx,dz),d:Math.hypot(d[0]-a[0],d[1]-a[1]),r:Math.atan2(dz,dx)*180/Math.PI}))
  }else if(n.type==='roof'){
   const part=g.nodes[n.children?.[0]]
   if(part)p.items.push(make('roof',0,0,l,{...prev,l,x:n.position[0],z:n.position[2],y:n.position[1],w:part.width,d:part.depth,h:Math.max(.02,Math.tan(part.pitch*Math.PI/180)*part.depth/2),r:-n.rotation*180/Math.PI}))
  }
 }
 return validate(p)
}
