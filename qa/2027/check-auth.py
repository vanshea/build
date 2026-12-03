from pathlib import Path
import json,http.client,base64
root=Path(__file__).resolve().parents[2]
cfg=json.loads((root/'qa/2027/runtime/connection.json').read_text())
token=base64.b64encode((cfg['username']+':'+cfg['password']).encode()).decode()
tests=[
('/home-original.html',False,401),('/home-original.html',True,200),('/home-values.html',False,200),('/compare.html',False,200),
('/work/',False,401),('/work/',True,200),
('/work/case-studies/mt-bank-commercial-banking-transformation/',False,401),
('/work/case-studies/mt-bank-commercial-banking-transformation/',True,200),
('/work/assets/vscimage/config.json',False,401),('/work/assets/vscimage/config.json',True,200),
('/work/assets/vscimage/generated/vanguard3200x1800-fullscreen-3200x1800.webp',False,401),
('/work/assets/videos/mt_movie.mp4',False,401),('/work/assets/videos/mt_movie.mp4',True,200),
('/work/portfolio/',False,401),('/work/portfolio/',True,200),
('/work/archive/build/work.html',False,401),
('/work/.htaccess',True,403),('/.git/config',False,403),
('/qa/2027/runtime/connection.json',False,403),
('/work.html',False,302),('/case-studies/',False,302),
('/portfolio/',False,302),('/assets/vscimage/config.json',False,302)]
results=[]
for path,authed,expected in tests:
 c=http.client.HTTPConnection('127.0.0.1',8766)
 c.request('GET',path,headers={'Authorization':'Basic '+token} if authed else {})
 r=c.getresponse();r.read()
 record={'path':path,'authenticated':authed,'status':r.status,'location':r.getheader('Location'),'robots':r.getheader('X-Robots-Tag'),'cache':r.getheader('Cache-Control')}
 results.append(record);assert r.status==expected,record
 if expected==401:assert r.getheader('WWW-Authenticate'),record
 if path.startswith('/work/') and expected in (200,401):assert 'no-store' in (r.getheader('Cache-Control') or ''),record
 c.close()
c=http.client.HTTPConnection('127.0.0.1',8766);c.request('GET','/work/',headers={'Authorization':'Basic '+base64.b64encode(b'preview:incorrect').decode()});r=c.getresponse();assert r.status==401;r.read();c.close()
(root/'qa/2027/auth-results.json').write_text(json.dumps(results,indent=2)+'\n')
print(len(results),'HTTP checks passed; wrong password also rejected.')
