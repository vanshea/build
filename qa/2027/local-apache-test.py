"""Temporary Apache preview. Uses throwaway credentials outside the web root."""
from pathlib import Path
import tempfile,subprocess,secrets,json
root=Path(__file__).resolve().parents[2]
temp=Path(tempfile.mkdtemp(prefix='vsc-2027-apache-'))
password=secrets.token_urlsafe(24)
auth=temp/'work.htpasswd'
subprocess.run(['/usr/sbin/htpasswd','-iBc',str(auth),'preview'],input=password+'\n',text=True,check=True,capture_output=True)
(root/'qa/2027/runtime/connection.json').write_text(json.dumps({'username':'preview','password':password,'origin':'http://127.0.0.1:8766','runtime':str(temp)}))
mods=['mpm_prefork','unixd','authn_core','authn_file','authz_core','authz_user','auth_basic','dir','rewrite','headers','mime','log_config']
config=f'ServerRoot "{temp}"\nServerName localhost\nListen 127.0.0.1:8766\nPidFile "{temp}/httpd.pid"\nErrorLog "{temp}/error.log"\n'
config+=''.join(f'LoadModule {m}_module /usr/libexec/apache2/mod_{m}.so\n' for m in mods)
config+=f'TypesConfig /etc/apache2/mime.types\nDocumentRoot "{root}"\n<Directory "{root}">\nOptions FollowSymLinks\nAllowOverride All\nRequire all granted\n</Directory>\n'
# Location merges after .htaccess; only the credential file is substituted for the test.
config+=f'<LocationMatch "^/(?:work/|home-original[.]html$)">\nAuthUserFile "{auth}"\n</LocationMatch>\n'
(temp/'httpd.conf').write_text(config)
print('Local Apache preview at http://127.0.0.1:8766; temporary credentials stored in ignored runtime file.',flush=True)
subprocess.run(['/usr/sbin/httpd','-X','-f',str(temp/'httpd.conf')],check=True)
