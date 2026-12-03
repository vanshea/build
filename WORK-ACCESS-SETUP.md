# SiteGround-managed portfolio access

Authentication is managed only in SiteGround. This project has no login form, password handler, stored credential, or client-side password gate.

## Stable protected path
Protect `/work/` on the selected domain. It contains:
- `/work/` and `/work/access.html`
- `/work/case-studies/`
- `/work/portfolio/`
- `/work/assets/` (including image config JSON, images and videos)
- `/work/large_web_portfolio/`
- `/work/archive/`, including the former homepage with detailed work content

`/access.html` remains public and links to the protected collection chooser. Old Work, case-study and asset URLs redirect into `/work/`. The old public homepage review is now only a redirect; its content is in `/work/archive/home-original.html`.

## Deployment order
1. Enable HTTPS Enforce for the selected domain in SiteGround. Verify its certificate and HTTPS redirects before enabling credentials.
2. In Site Tools > Security > Protected URLs, choose the correct domain and protect the entire `/work/` path. Assign credentials only there. This can be configured before uploading the work files to avoid a public interval.
3. Upload the prepared website package. Never replace the SiteGround-managed `/work/.htaccess`. It is excluded from both the upload package and Build's GitHub FTP workflow. Remove any old application-auth directives before SiteGround creates its rules; do not delete SiteGround's rules afterward.
4. Remove obsolete public copies listed in `qa/upload-2027/REMOVE-OLD-PATHS.txt`, after checking the corresponding new files. Check old public asset URLs redirect and ultimately challenge for credentials.
5. Delete any custom-login leftovers listed in `qa/upload-2027/REMOVE-CUSTOM-AUTH.txt` if they were uploaded. Do not remove the host-managed password file or `.htaccess`.
6. Purge old CDN/server caches. Confirm NGINX/CDN/static-image handling does not bypass Protected URLs. Ask SiteGround to correct this if direct files remain public.

The package is for build.vanshea.com and retains staging noindex. Do not upload it directly as Livesite. No remote configuration has been changed here.

## Required checks after SiteGround protection is enabled
Use a fresh private browsing window and the actual HTTPS domain:
1. Open `/work/` and `/work/case-studies/`: expect a native credential prompt, with a 401 challenge before login.
2. Supply the SiteGround credentials: pages and assets load normally.
3. Use another private session without credentials: direct pages, private image/video URLs and `/work/assets/vscimage/config.json` must return 401, never protected content.
4. `/` and `/access.html` must remain public and return 200.
5. Test a direct private image, video, JSON, PDF (if present) and archived original page. Also test old redirects and any cached copies. Protected responses should be private/no-store and noindex.
6. If any public API serves the same portfolio data, disable it or protect it separately. This static package has no API server; its image config is inside `/work/`. The local development app's API behavior is not deployed by this package.

These server-level authentication checks cannot be certified until you enable Protected URLs. Localhost:3000 is a content preview and does not provide SiteGround authentication. No username/password should be entered into a local application form.

Official instructions: https://www.siteground.com/kb/password-protect-url
