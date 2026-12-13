# Win95 theme review — 2026-12-11

Build only. Nothing was committed, uploaded, or copied into Livesite.

## Implementation

- Clear is replaced by Win95 (`theme2`); stored `theme1` migrates on load. Wild remains the default. Native footer radio inputs retain checked and aria-checked state.
- Added `assets/themes/win95.css`, deferred `win95.js`, ten original SVG icons, W95FA WOFF2 and its supplied OFL license. See `assets/themes/win95-CREDITS.md`.
- Updated switcher HTML, shared `assets/home/agency-home.js`, legacy `script.js`, and removed Clear-specific rules from `agency-home.css` and `styles.css`.
- Every theme style selector is scoped to theme2. Dynamic window headings are restored when leaving Win95. No changes to OS7's stylesheet or other themes' color declarations.
- Desktop uses a top menu bar so navigation stays familiar while sections become desktop windows. Below 1024px, Start navigation and a local clock occupy a safe-area-aware bottom taskbar. Decorative caption glyphs are hidden from accessibility APIs.
- W95FA supplies UI chrome and headings at fixed sizes. Arial supplies long body copy, with mobile paragraphs at 16px, for readability instead of forcing bitmap typography throughout.
- Start supports initial focus, wrapping Tab, Escape, outside dismissal and link dismissal. Reduced motion removes its slide. Existing animation pause controls remain available.
- Build saves a host-only cookie, so staging choices do not write a shared production-domain cookie.

## Verification and limits

- Static link check: 61 HTML pages, 2,208 references, zero errors.
- Browser iframe layout checks: homepage, Experience, Studio, Access, AI Design, Work, Case Studies and 401 at 320, 375, 390, 430, 768, 1024 and 1440px. No horizontal overflow or broken loaded images on these pages. Footer radios fit; mobile taskbar is visible only below 1024px.
- Additional active case-study and share pages passed 375px checks.
- Verified legacy theme migration on homepage, Experience and Work. Menu focus wrapping, Escape and outside dismissal passed. Switching to Contrast, OS7 and Wild removed injected chrome and restored original headings.
- Visually inspected mobile homepage/Start and desktop homepage in the in-app browser. No homepage console errors observed. JavaScript syntax checks passed.
- Native iOS Safari and standalone Chrome were not available in this verification session. Physical touch, iOS safe-area behavior and full visual regression comparisons of all three other themes remain review items. Do not treat responsive browser checks as device certification.
- Legacy `work/archive/build/` snapshots have old `/build/assets/` URLs, some inaccessible/redirecting demos, hard-coded OS7 initializers and occasional overflow. They are not current navigation destinations. Their old resource failures were not repaired by this theme task. `work/archive/home-original.html` also references a pre-existing missing `/assets/vscimage/` image. These are exceptions to complete archived-page coverage.
- Livesite file hashes match the pre-edit snapshot.

## Review and promotion

1. Serve Build as the document root (currently http://127.0.0.1:8766/) and select Win95 in the footer. Use the production-equivalent root rather than a file URL.
2. Review on a real iPhone and desktop Chrome, including all four themes and protected Work routes.
3. Exact changed/new runtime files are listed one per line in `WIN95-UPLOAD-FILES.txt`, relative to Build. The list also includes modified legacy snapshots; skip archived snapshots if they are intentionally excluded from your deployment.
4. After approval, copy the corresponding assets and theme changes into Livesite carefully. Do not blindly overwrite entire Build HTML files: retain production canonical URLs, indexing policy and server authentication configuration. Re-run Livesite's link check before upload.
5. Upload approved files to their matching server paths. Keep the font license with the font. Do not upload `qa/win95/`, this notes file, or the upload manifest. Do not run variants:sync.
