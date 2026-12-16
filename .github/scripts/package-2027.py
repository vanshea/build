#!/usr/bin/env python3
"""Package the reviewed Build tree without local review data or secrets."""

import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
RELEASE = ROOT / "qa/upload-2027"
TARGET = RELEASE / "ftp-upload"

EXCLUDED_NAMES = {
    '.DS_Store',
    '.well-known',
    'FileZilla.xml',
    '__MACOSX',
    '__pycache__',
    '_notes',
    'backups',
    'blog',
    'build',
    'comingsoon',
    'livesite',
    'log42626',
    'node_modules',
    'originals',
    'php_errorlog',
    'qa',
    'views',
}
SOURCE_SUFFIXES = {
    '.ejs',
    '.gz',
    '.key',
    '.log',
    '.md',
    '.pem',
    '.php',
    '.py',
    '.sh',
    '.sql',
    '.tar',
    '.zip',
}
ROOT_PREVIEWS = {"home-original.html", "compare.html", "home-values.html"}

REMOVE_CUSTOM_AUTH = """portfolio-auth.php
portfolio-auth-lib.php
portfolio-file.php
.portfolio-credentials.php
assets/home-values/access-login.js
"""
BEFORE_UPLOAD = """Upload ftp-upload contents to the Build domain document root, not a /build/ folder.
Enable HTTPS Enforce and protect /work/ in SiteGround Site Tools > Security > Protected URLs. Set credentials there, never in this project. Preserve SiteGround-managed work/.htaccess; this package does not include it.
Confirm unauthenticated requests to /work/ pages, images, videos and JSON are denied by SiteGround, including through NGINX/CDN.
After verifying the moved files and redirects, remove old remote paths in REMOVE-OLD-PATHS.txt; FTP may retain deleted files.
This is a Build package with staging noindex and build.vanshea.com metadata. Do not upload it directly as Livesite.
"""


def omit(path):
    return (
        path.is_symlink()
        or path == ROOT / "work/.htaccess"
        or path.name in EXCLUDED_NAMES
        or path.name.startswith((".git", "._", ".env", ".work-auth"))
        or path.suffix.lower() in SOURCE_SUFFIXES
        or "htpasswd" in path.name.lower()
        or (path.parent == ROOT and path.name in ROOT_PREVIEWS)
    )


def copy_files(folder):
    """Yield manifest paths in sorted, depth-first copy order."""
    for path in sorted(folder.iterdir()):
        if omit(path):
            continue
        if path.is_dir():
            yield from copy_files(path)
            continue

        relative = path.relative_to(ROOT)
        destination = TARGET / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, destination)
        yield relative.as_posix()


def main():
    moves = json.loads((ROOT / "qa/2027/route-moves.json").read_text())
    old_paths = "\n".join(moves) + "\n"

    # Only replace this script's generated upload directory.
    if TARGET.exists():
        shutil.rmtree(TARGET)
    TARGET.mkdir(parents=True)
    files = list(copy_files(ROOT))

    (RELEASE / "UPLOAD-FILES.txt").write_text("\n".join(files) + "\n")
    (RELEASE / "REMOVE-CUSTOM-AUTH.txt").write_text(REMOVE_CUSTOM_AUTH)
    (RELEASE / "REMOVE-OLD-PATHS.txt").write_text(old_paths)
    (RELEASE / "BEFORE-UPLOAD.txt").write_text(BEFORE_UPLOAD)
    print(f"{len(files)} website files: {TARGET}")


if __name__ == "__main__":
    main()
