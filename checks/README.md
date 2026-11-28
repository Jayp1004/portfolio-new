# Browser checks

Run before every deploy:

```
npm run check        # build, then run every check (about 20 minutes)
npm run check:only   # check the build already in dist
ONLY=nav,parts npm run check:only   # a subset
```

They drive Google Chrome (headless) against the built site on port 4181 and end with one PASS/FAIL list.
Set `CHROME_PATH` if Chrome isn't at `C:/Program Files/Google/Chrome/Application/chrome.exe`.
Raw output lands in `checks/.out/` (not committed).

| Check | Script | What it proves |
| --- | --- | --- |
| splash | `splash.mjs` | The splash shows once per visit, lands on the name within 1.5px, can be skipped, stays away with reduced motion, on links to a section and on the 404, and ends by itself without scripts |
| motion | `w2.mjs` | Page transitions pair the right titles, drawer depth, word reveals, magnetic buttons, tilt, drawn underlines, the reading line; reduced motion turns them off |
| nav | `nav.mjs` | Pages swap without reloads, Back and Forward, focus and scroll on a new page, odd addresses give the 404, contents links |
| keys | `keys.mjs` | The whole site works from the keyboard |
| parts | `newparts.mjs` | HRMS case study and demo, next-case chain, CV page and PDF, sitemap, theme switch, phone contents, demos that wait until they're near the screen |
| a11y | `a11y.mjs` | axe-core (WCAG 2.2 A and AA) on every page, desktop and phone, light and dark |
| contrast | `contrast.mjs` | Every piece of text meets WCAG AA contrast, light and dark |
| reflow | `manual.mjs` | Nothing scrolls sideways at 320px, with or without increased text spacing (WCAG 1.4.10, 1.4.12) |

Lighthouse isn't part of it, because its scores vary from run to run. Run it by hand on the preview build when the
script size changes.
