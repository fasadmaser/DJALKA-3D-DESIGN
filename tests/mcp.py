import os, ssl, secrets, tempfile, subprocess, json, urllib.request, urllib.error
from pathlib import Path
with tempfile.TemporaryDirectory() as d:
 d=Path(d)
 cert,key,project,token=[d/n for n in ('cert','key','house.json','token')]
 token.write_text(secrets.token_hex(32))
 project.write_bytes(subprocess.check_output(['node','--input-type=module','-e',"import {sample} from './web/model.js';console.log(JSON.stringify(sample()))"]))
 subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1','-keyout',key,'-out',cert],check=True,stderr=subprocess.DEVNULL)
 server=subprocess.Popen(['node','server/mcp.mjs'],env={**os.environ,'MCP_TOKEN_FILE':str(token),'MCP_PROJECT':str(project),'MCP_CERT':str(cert),'MCP_KEY':str(key),'MCP_PORT':'18563'},stdout=subprocess.PIPE)
 try:
  assert b'Ready' in server.stdout.readline()
  def rpc(method,args={},auth=True):
   r=urllib.request.Request('https://127.0.0.1:18563/mcp',json.dumps(dict(jsonrpc='2.0',id=1,method=method,params=args)).encode(),{'Authorization':'Bearer '+(token.read_text() if auth else 'invalid'),'Content-Type':'application/json'})
   return json.load(urllib.request.urlopen(r,context=ssl.create_default_context(cafile=str(cert)),timeout=5))
  try:rpc('tools/list',auth=False);raise AssertionError()
  except urllib.error.HTTPError as ex:assert ex.code==401
  assert 'capabilities' in rpc('initialize')['result']
  assert len(rpc('tools/list')['result']['tools'])==5
  def call(name,**args):return json.loads(rpc('tools/call',dict(name=name,arguments=args))['result']['content'][0]['text'])
  data=call('design_read')
  assert len(call('design_cost'))==len(data['items'])
  assert call('design_pascal')['rootNodeIds']
  x=call('design_add_copy',kind='wall',x=1,z=2,width=5,level=1)
  assert len(json.loads((d/x['file']).read_text())['items'])==len(data['items'])+1
  y=call('design_quote_copy',id=data['items'][0]['id'],price=3,waste=4)
  assert json.loads((d/y['file']).read_text())['items'][0]['price']==3
  assert data==call('design_read')
  print('PASS HTTPS, 401, MCP initialize/list, all five tools, unchanged source')
 finally:server.terminate();server.wait()
