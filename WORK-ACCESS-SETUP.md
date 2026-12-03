# Protected Work setup and release

## Prepared layout
- /work/ holds the existing VSCimage Work page.
- /work/case-studies/ holds the case-study index and five case studies.
- /work/portfolio/ retains the three experimental portfolio versions.
- /work/assets/ holds project images, gallery JSON, case-study media, responsive images, videos, and the patent embed.
- /work/large_web_portfolio/ holds the older portfolio imagery.
- /work/archive/ retains older preview copies.
- Root .htaccess redirects the old URLs with temporary 302 responses while staging is under review.
- /home-original.html is separately protected with the same realm and password file because it contains the old detailed work section.
- No password or password hash is committed. Authentication fails closed until the configured password file exists and Apache can read it.
- noindex/nofollow/noarchive and private/no-store headers are set on the protected area. noindex is supplemental, not access control.

## Required NGINX check
Ask the host to pass ALL /work/ requests, including images, videos, JSON and PDFs, through Apache authentication. Disable proxy/CDN/static caching for that prefix and the original review page. Apply the same treatment to the old paths until they have redirected:
 /work.html
 /case-studies/
 /portfolio/
 /assets/vscimage/
 /assets/case-studies/
 /assets/responsive/
 /assets/videos/
 /assets/embeds/
 /large_web_portfolio/
 /assets/index.html
 /assets/experience.html
 /build/

If the host directly serves those files from NGINX, Apache .htaccess cannot protect them. Have the host enforce Basic Auth at NGINX or route every protected request to Apache. Purge existing cached copies. Also block dotfiles and repository directories in NGINX. Keep the dated backup outside the host's public tree.

## macOS password file and Apache
Run in Terminal. These commands create a private directory outside /Library/WebServer/Documents and let the standard Mac Apache worker group read the password file. Substitute your configured Apache group if it differs from _www.

    sudo mkdir -p /Library/WebServer/private
    sudo chown root:_www /Library/WebServer/private
    sudo chmod 750 /Library/WebServer/private
    sudo /usr/sbin/htpasswd -cB /Library/WebServer/private/vanshea-work.htpasswd portfolio
    sudo chown root:_www /Library/WebServer/private/vanshea-work.htpasswd
    sudo chmod 640 /Library/WebServer/private/vanshea-work.htpasswd

htpasswd prompts for your password. Use -c only for initial creation. To change or add a user later, omit -c:

    sudo /usr/sbin/htpasswd -B /Library/WebServer/private/vanshea-work.htpasswd portfolio

The prepared .htaccess files both use this local absolute path.

Configure the local Apache virtual host to serve Build as its document root. For example, add a dedicated port in the configuration included by /etc/apache2/httpd.conf:

    Listen 127.0.0.1:8766
    <VirtualHost 127.0.0.1:8766>
        ServerName localhost
        DocumentRoot "/Library/WebServer/Documents/build"
        <Directory "/Library/WebServer/Documents/build">
            Options FollowSymLinks
            AllowOverride AuthConfig FileInfo Indexes Limit Options
            Require all granted
        </Directory>
    </VirtualHost>

The root and protected .htaccess files also need mod_rewrite, mod_headers, and mod_dir, plus mod_auth_basic, mod_authn_file, mod_authn_core, mod_authz_user and mod_authz_core. Enable their LoadModule lines if needed. Validate before restarting:

    sudo apachectl configtest
    sudo apachectl graceful

The temporary isolated verification server also uses 8766. Stop it before enabling that port in system Apache. Python's http.server ignores .htaccess and cannot test or provide password protection.

## Host password file
With SSH, create the file outside the production document root:

    mkdir -p "$HOME/private"
    chmod 750 "$HOME/private"
    htpasswd -cB "$HOME/private/vanshea-work.htpasswd" portfolio
    chmod 640 "$HOME/private/vanshea-work.htpasswd"
    realpath "$HOME/private/vanshea-work.htpasswd"

Have the host set the directory/file group so its Apache process can traverse/read them. Paste the absolute path printed by realpath into AuthUserFile in BOTH root .htaccess and work/.htaccess. The Mac path cannot work on Linux. If htpasswd is unavailable on the host, create the bcrypt file locally and transfer it securely to the host's private location, or use the host's directory-password tool.

If storage outside the web root is unavailable, place the file at /work/.htpasswd and update both AuthUserFile paths to its absolute filesystem path. The protected .htaccess denies hidden files. The host must also deny that file at NGINX. Verify direct download gives 403/404 even when authenticated.

## Authentication checks
Use a fresh private browser window, then command-line checks. Supply your chosen username; curl prompts for the password.

    curl -i http://127.0.0.1:8766/work/
    curl -i -u portfolio http://127.0.0.1:8766/work/
    curl -i http://127.0.0.1:8766/work/assets/vscimage/config.json
    curl -I http://127.0.0.1:8766/work.html

Expected results: 401 and WWW-Authenticate without credentials; 200 with correct credentials; 401 for wrong credentials; old work.html returns a redirect to the protected route. Repeat for a case study, image, video and portfolio page. Verify X-Robots-Tag and Cache-Control: private, no-store. Repeat on HTTPS staging and production to exercise NGINX, including a new unauthenticated request after an authenticated one. A public cache must never serve the authenticated result.

Basic Auth uses browser-native prompts and offers no reliable website logout button. Closing the private browsing session clears that test session.

## Production approval and GitHub Desktop steps
1. Approve home-values.html, its copy, and the 375px/1440px comparisons in all four themes. index.html is deliberately unchanged and still contains detailed public work descriptions. Replacing it is part of this approval.
2. Confirm the private password-file path, permissions, NGINX routing, cache exclusions, and HTTPS on the host. Create credentials separately from Git.
3. After approval, promote the protected work tree and changed public files into Livesite using the exact change/move manifests in qa/2027/. Preserve WordPress and production-only files. Do not blindly copy the entire Build tree.
4. Copy the approved home-values.html to Livesite/index.html. Change its Home links and canonical/og:url from /home-values.html to /. Normalize first-party metadata from https://build.vanshea.com to https://www.vanshea.com.
5. Remove staging noindex from public production pages only. Retain protected-area, error-page, and iframe-demo exclusions. Remove private Work URLs from the production sitemap and set lastmod for the changed public pages.
6. Apply the new Work redirect/auth directives to the existing production root .htaccess while preserving the working WordPress and HTTPS rules. Keep DirectoryIndex index.html index.php. Use the host AuthUserFile path in both auth blocks, or omit the original-review block when excluding that page from production.
7. Remove the obsolete public copies at the exact moved paths listed in qa/2027/route-moves.json from the production release. The remote FTP deployment may retain old files even when Git records their deletion. Confirm remote removal or effective authentication at NGINX for those old paths.
8. Exclude home-original.html, home-values.html, compare.html, qa/, review Markdown, passwords, the backup, blog/, .git*, logs and editor metadata from production upload. Keep the files used by the approved homepage in assets/home-values/.
9. Run the static checker against Livesite, then prepare and inspect the production upload package. The Build checker now understands the explicit old-route redirects; promote this checker helper to the Livesite repository if its deployment workflow needs the same validation.
10. In GitHub Desktop select the Livesite repository. Review every change, including moved/deleted files and production domain/indexing settings. Commit only the approved release and push origin. Inspect the workflow result; a successful workflow is followed by browser and authentication checks on the public domain.
11. Purge CDN/proxy caches and verify unauthenticated HTML, JSON, images and videos, authenticated access, old redirects, homepage teaser, Blog, mobile menu, themes, and contact.

The verification performed locally proves Apache behavior. Production NGINX configuration, credentials, remote removals, and release approval remain deployment dependencies.

## Designed access page
The proposed homepage routes Work and Case Studies through /access.html. Its Unlock button opens /work/access.html, a protected chooser for both collections. Apache provides the browser login prompt; the HTML page never collects or stores passwords. Both destinations use the same realm and password file. The private Sites replica labels its chooser as a design preview and contains no protected portfolio content.
