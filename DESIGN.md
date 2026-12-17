# Design rules

A pixel-studio portfolio: flat framed panels in white, navy and slate, with one blue for actions. The style is inspired by rajnish.me; all code, art, lettering and text here are our own. Never copy art, code or wording from that site.

- **Colour:** use the tokens in `src/styles/global.css`. Day is the default (`data-theme="light"` on `<html>`); night is the visitor's choice. The approach is borrowed from stripe.com: near-white background, navy text, slate for secondary text. No purple or violet. `--primary` (blue) is for the main action, the current page and focus. `--good` is for results. `--accent` is for links and roles. Orange belongs to the drawings (hoodie, ball) and not to controls.
- **Shape:** square corners, 1px borders. Only things you can press have the hard 2px shadow. No gradients, no blur, no rounded corners.
- **Type:** Archivo for text. `--mono` only for tool names, numbers and their labels, and the terminal. Pixel lettering (`PixelText.astro`, `src/lib/pixelfont.ts`) only for the name, tags and headings of the studio and ArnavOS.
- **Art:** drawn from rectangles in code, on a whole-pixel grid, `shape-rendering: crispEdges` or `imageSmoothingEnabled = false`.
- **Access:** everything in the studio and ArnavOS is also on the normal pages. Both work with keyboard, mouse and touch, respect reduced motion, and show a plain list of links without JavaScript.
- **Layout:** logical CSS properties only, nothing scrolls sideways at 360px.
- **Copy:** plain words in sentence case. All facts come from `src/data/resume.ts`. Never invent facts, numbers or testimonials. No phone number or client company names.

## Read and Play

One site, two ways in, switched from the header. **Play** is the home page, the studio and ArnavOS. **Read** is `/about/`: who Arnav is, then selected work, experience and skills. Both use the same tokens, panels and header. `/simple/` forwards to `/about/`.

- The personal text is `aboutMe` in `src/data/resume.ts`. Only Arnav supplies those facts.
- The portrait (`Portrait.astro`, on both the home page and Read) is `public/arnav-cartoon.png`, a hand-drawn cartoon on a 48 by 48 grid, in flat colours with a dark outline. Show it at whole multiples (288px). Arnav does not want a pixelated photo, and no photo of him is in this repo.
- Basketball and football get one short section. They are not the theme of this page.
- Demos (`src/components/demos/`) must explain real work. Rules live in plain files (`cycle.ts`, `agentFlow.ts`) and separate `*View.ts` files draw them. Demo data is made up, and the page says so.
- On the LangGraph diagram, label what is Arnav's and what the team built.
- A case study (`caseStudy` in `resume.ts`) covers the whole product. Every area says "My part" or "Built by the team". Describe only what a customer would be told: no customer names, internal tools or security details.
