"""Offline file bridge to an authenticated Pascal self-host. No overwrite."""
import json, sys, os, urllib.request as net, urllib.parse as urls, http.cookiejar
from pathlib import Path
import getpass, re

base=os.environ.get('PASCAL_PUBLIC_URL','http://127.0.0.1:3000').rstrip('/')
u=urls.urlsplit(base)
if (u.scheme!='https' and not (u.scheme=='http' and u.hostname in ('127.0.0.1','localhost'))) or u.username or u.query or u.fragment or u.path:
    sys.exit('Set PASCAL_PUBLIC_URL to your trusted HTTPS origin or loopback')
class Direct(net.HTTPRedirectHandler):
    def redirect_request(self,*a):raise ValueError('Unexpected redirect')
op=net.build_opener(net.ProxyHandler({}),net.HTTPCookieProcessor(http.cookiejar.CookieJar()),Direct())
def api(path,data=None):
    req=net.Request(base+'/api/'+path,data=json.dumps(data).encode() if data is not None else None,headers={'content-type':'application/json','Origin':base})
    with op.open(req,timeout=30) as res:return json.loads(res.read(8000000) or '{}')
def main():
    if len(sys.argv)!=3:sys.exit('exchange.py push pascal.json | pull SCENE_ID')
    action,arg=sys.argv[1:]
    api('auth/login',dict(password=getpass.getpass('Пароль Pascal: ')))
    if action=='push':
        graph=json.loads(Path(arg).read_text())
        if not graph.get('rootNodeIds') or not graph.get('nodes'):sys.exit('Export a Pascal scene first')
        r=api('scenes',dict(name='DJALKA',graph=graph))
        saved=api('scenes/'+r['id'])['graph']
        if set(saved['nodes'])!=set(graph['nodes']):sys.exit('Scene verification failed')
        print(base+'/project/'+r['id'])
    elif action=='pull' and re.fullmatch('[a-zA-Z0-9_-]+',arg):
        with open('pascal-'+arg+'.json','x') as out:json.dump(api('scenes/'+arg)['graph'],out)
    else:sys.exit('Unknown command or invalid id')
if __name__=='__main__':main()
