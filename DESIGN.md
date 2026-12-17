# Design rules

A pixel-studio portfolio: flat framed panels at night, with a basketball-orange main colour. The style is inspired by rajnish.me; all code, art, lettering and text here are our own. Never copy art, code or wording from that site.

- **Colour:** use the tokens in `src/styles/global.css` (`--bg --bar --surface --inset --ink --muted --line --edge --shadow --primary --on-primary --accent --good`). Night is the default; `data-theme="light"` on `<html>` is day. `--primary` is for the main action, the current page and focus. `--good` is for results. `--accent` is for links and roles.
- **Shape:** square corners, 1px borders. Only things you can press have the hard 2px shadow. No gradients, no blur, no rounded corners.
- **Type:** Archivo for text. `--mono` only for tool names, numbers and their labels, and the terminal. Pixel lettering (`PixelText.astro`, `src/lib/pixelfont.ts`) only for the name, tags and headings of the studio and ArnavOS.
- **Art:** drawn from rectangles in code, on a whole-pixel grid, `shape-rendering: crispEdges` or `imageSmoothingEnabled = false`.
- **Access:** everything in the studio and ArnavOS is also on the normal pages. Both work with keyboard, mouse and touch, respect reduced motion, and show a plain list of links without JavaScript.
- **Layout:** logical CSS properties only, nothing scrolls sideways at 360px.
- **Copy:** plain words in sentence case. All facts come from `src/data/resume.ts`. Never invent facts, numbers or testimonials. No phone number or client company names.

## The simple page (`/simple/`)

A separate look for people who want the short version. It shares the content in `src/data/resume.ts` and none of the pixel styling.

- Tokens are at the top of `src/styles/simple.css`: colours with one job each, one typeface, fixed type and spacing sizes.
- Orange is only for the opening band. Blue marks chat, links, focus and main buttons.
- Every demo explains a real problem. Its rules live in plain files (`syncModel.ts`, `pipes.ts`, `filingRules.ts`, `game.ts`) and separate files draw it.
- Demo data is made up, and the page says so.
