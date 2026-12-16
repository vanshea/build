# Build website

This folder is the separate `vanshea/build` GitHub repository. Publish its public
files at the document root of https://build.vanshea.com, without a `/build/` URL
prefix. Canonical and social URLs use the build domain; HTML pages carry noindex
so this review copy does not compete with the production site.

From this repository's root:

- Check static links with `python3 .github/scripts/check-static-links.py . --origin https://build.vanshea.com`.
- For a manual FTP release, run `python3 .github/scripts/package-2027.py`.
  This replaces `qa/upload-2027/ftp-upload/` and rewrites the four release
  lists and instructions beside it. Save any local edits there first.
- Read `qa/upload-2027/BEFORE-UPLOAD.txt` and `WORK-ACCESS-SETUP.md` before
  uploading. Use `qa/upload-2027/UPLOAD-FILES.txt` as the file list and
  preserve SiteGround's managed `work/.htaccess`.

Local preview from this folder: `python3 -m http.server 8766 --bind 127.0.0.1`.
Open http://127.0.0.1:8766/. This previews the same domain-root path structure.

The existing Deploy Build workflow runs when main is pushed or when manually
started from GitHub Actions. It validates local links and uploads directly from
the checkout using the workflow exclusions. It targets the
`Siteground Build` environment. Its `DEPLOY_PATH` must be the Build host's
document root as seen by that FTP account, with a trailing slash. The workflow
uses the existing FTP_SERVER, FTP_USERNAME, and FTP_PASSWORD secrets.

After reviewing the file changes, stage only the public release and helpers:
`git add --pathspec-from-file=.github/scripts/GITHUB-FILES.txt` from this folder.
Inspect the staged changes before committing and pushing. Pushing main triggers
the existing FTP deployment to the Build document root. `GITHUB-FILES.txt` also includes new assets that
were present locally but had not yet been tracked in Git.

The static upload excludes WordPress, nested preview copies, Git internals,
source templates, editor metadata, and local logs. Blog links intentionally
open https://www.vanshea.com/blog/.

`npm run variants:sync` in the parent project regenerates both folders from
older root sources. Do not use it during this release; it can replace direct
edits and copy preview prefixes back into these files.
