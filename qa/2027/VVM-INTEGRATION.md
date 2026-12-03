# Values / Vision / Mission integration

Inserted in home-values.html inside the existing section labelled by values-title, after its h2 and before the three original articles. Original index.html and Livesite remain unchanged.

The two supplied animation files are exact copies extracted from the attachment. They live in assets/home/, beside the existing journey-map-animation files. Step headings remain h3; the CTA targets the existing #contact.

Scoped integration rules in assets/home-values/values.css constrain the copy grid, map the existing font tokens, use theme backgrounds for non-Wild label chips, use button text tokens for Vision/Mission badges, enlarge control targets, and respect hidden controls. An integration script pauses decorative CSS motion outside the viewport and pauses playback in a background tab. The original animation implementation is unchanged.

Checks: Chrome 390px and 1440px, Wild/Clear/Contrast/OS7; no runtime exceptions or missing resources. Automatic steps 1/2/3/4, pause, direct step selection and reduced-motion complete scene verified. Mobile DOM copy fits its section. Build link check: 60 pages, 2151 local references, zero errors.

Review limits: the supplied SVG tag labels are small at phone width; they were not enlarged or rearranged because the supplied scene was to remain unchanged. Contrast intentionally uses its own yellow accents rather than the Wild pink/cyan/lime. Native Safari and physical iPhone testing was not performed.
