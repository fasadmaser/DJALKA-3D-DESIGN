"""Authenticated local Pascal RPC and file round trip with disposable storage."""
import tempfile,subprocess,json,os
with tempfile.TemporaryDirectory() as home:
 p=subprocess.Popen(['node_modules/.bin/pascal','mcp','connect'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,env={**os.environ,'HOME':home},stderr=subprocess.DEVNULL)
 def call(method,params={}):
  p.stdin.write(json.dumps(dict(jsonrpc="2.0",id=2,method=method,params=params))+'\n');p.stdin.flush()
  while True:
   s=p.stdout.readline()
   if not s:raise RuntimeError('exit')
   a=json.loads(s)
   if 'id' in a:return a.get('result',a)
 try:
  assert 'serverInfo' in call('initialize',dict(protocolVersion='2025-06-18',capabilities={},clientInfo=dict(name='Djalka',version='1')))
  p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');p.stdin.flush()
  tools=call('tools/list')['tools'];print(len(tools),'Pascal tools')
  for name,args in [('create_project',dict(name='Test studio')),('get_scene',{}),('save_scene',dict(name='Studio test',id='designcopy')),('list_scenes',{})]:
   result=call('tools/call',dict(name=name,arguments=args))
   print(name,'OK' if not result.get('isError') and 'content' in result else 'ERROR')
   assert not result.get('isError') and 'content' in result
 finally:p.terminate();p.wait()
