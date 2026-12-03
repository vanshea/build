#!/usr/bin/env python3
"""Package the reviewed Build tree without local review data or secrets."""
from pathlib import Path
import shutil, json, sys
root = Path(__file__).resolve().parents[2]
release = root / 'qa/upload-2027'
target = release / 'ftp-upload'
excluded = {'.DS_Store', '.well-known', '__MACOSX', '_notes', 'log42626', 'blog', 'build', 'livesite', 'comingsoon', 'views', 'node_modules', 'originals', 'backups', 'FileZilla.xml', 'php_errorlog', 'qa', '__pycache__'}
source_only = {'.md','.py','.sh','.log','.php','.ejs','.sql','.pem','.key','.tar','.gz','.zip'}
def omit(p):
 return p.name in excluded or p.name.startswith(('.git','._','.env','.work-auth')) or p.suffix.lower() in source_only or 'htpasswd' in p.name.lower() or p.name in {'home-original.html','compare.html'}
# Only replace this script's generated upload directory.
if target.exists(): shutil.rmtree(target)
target.mkdir(parents=True)
files=[]
def copy(folder):
 for p in sorted(folder.iterdir()):
  if omit(p) or p.is_symlink(): continue
  if p.is_dir(): copy(p)
  else:
   rel=p.relative_to(root);out=target/rel;out.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,out);files.append(rel.as_posix())
copy(root)
(release/'UPLOAD-FILES.txt').write_text('\n'.join(files)+'\n')
moves=json.loads((root/'qa/2027/route-moves.json').read_text())
(release/'REMOVE-OLD-PATHS.txt').write_text('\n'.join(moves)+'\n')
(release/'BEFORE-UPLOAD.txt').write_text('Upload ftp-upload contents to the Build domain document root, not a /build/ folder.\nSet AuthUserFile in .htaccess and work/.htaccess to the host absolute private password-file path before upload. No password file is included.\nConfirm NGINX forwards protected /work/ files to Apache and does not cache them.\nAfter verifying the moved files and redirects, remove old remote paths in REMOVE-OLD-PATHS.txt; FTP may retain deleted files.\nThis is a Build package with staging noindex and build.vanshea.com metadata. Do not upload it directly as Livesite.\n')
print(f'{len(files)} website files: {target}')
