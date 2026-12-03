# 2027 staging verification

- Full Build backup: /Library/WebServer/Documents/build-backup-20261203, verified identical before edits.
- index.html and home-original.html match the backed-up index byte for byte after edits.
- Static links: 58 HTML pages, 2089 local references, 0 errors.
- JavaScript syntax and git diff whitespace checks passed.
- Chrome: all four themes at 375 and 1440 CSS pixels; no horizontal overflow, theme selection and mobile navigation passed. OS7 surfaces rechecked after final scoped adjustment.
- Comparison: both iframe widths (375 and 1440), stacked toggle and outer overflow checked.
- Isolated local Apache: 23 route/auth checks and wrong-password rejection passed, covering HTML, images, video, JSON, old redirects, protected originals, hidden files and private cache headers.
- Browser route checks: original, Work, case-study index/detail, portfolio gallery, Experience and AI Design. No broken loaded images. Existing /api/analytics/config requests return 404 on the static local server on the case-study index and AI Design pages.
- Safari, physical iPhone, host Apache/NGINX routing and public deployment were not verified.
- Local Apache uses throwaway credentials from ignored runtime/connection.json. Real credentials have not been created or deployed.

## File lists
BUILD-UPLOAD-FILES.txt is the exact changed/new staging web-file list relative to Build. It is NOT an approved production package. Apply the server-specific auth setup first. REMOVED-PUBLIC-PATHS.txt lists removed source paths; old server copies must also be removed after verifying their redirects. CHANGED-FILES.txt also includes source tooling and documentation. The majority of changes are moves of existing assets into work/.

Do not upload the backup, qa/, Git internals, password files, or local test credentials. Do not copy staging noindex/domain settings into public Livesite pages. Follow WORK-ACCESS-SETUP.md for promotion after approval.
