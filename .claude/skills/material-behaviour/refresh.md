# Refresh the M3 text

The quotes in this skill come from m3.material.io on **2026-12-17**. Use this method to read a page again or to read a page that has no file yet.

m3.material.io is an Angular app. A plain fetch of a page URL returns an empty shell. The page text loads as JSON.

## Steps

1. Fetch `https://m3.material.io/` and find the main script: `/static/angular/main.<hash>.js`.
2. In that script, find:
   - `carbonVersion`: the content version, such as `2026-12-17_12-20-16`.
   - The map from page slug to file: entries `{"slug":"components/bottom-sheets","exportedCarbonFileId":"<id>.json"}`. One file holds all tabs of a page (Overview, Specs, Guidelines, Accessibility).
3. Fetch `https://m3.material.io/_dsm/content/m3/<carbonVersion>/<fileId>.json`, with the `exportedCarbonFileId` of the page as `<fileId>`.
4. Read the text in the JSON: `sections[].name` is the tab, and `sections[].contentBlocks[].contentChunks[]` hold the text as HTML in `htmlValue` and captions in `footer`. Strip the tags and read only the tabs you need. Quote it word for word in the pattern file, with the page URL.
5. When the text changes a rule, update the pattern file and the snapshot date here. When it changes an "Our choice" line in `DESIGN.md`, update `DESIGN.md` too.

Use only the latest M3 (including M3 Expressive). When M3 is silent, check Android sources: Jetpack Compose Material 3 (`androidx`) and MDC-Android docs. Mark such a rule "Unconfirmed in M3".
