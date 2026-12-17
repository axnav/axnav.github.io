# Portfolio

Static site for Arnav Kumar, built with Astro and plain CSS. No analytics, cookies or external requests.

## Run it

```
npm install
npm run dev       # http://localhost:4321
npm run build     # writes dist/
npm run check     # type check
```

Needs Node 22.

## Edit content

All text lives in `src/data/resume.ts`. The home page shows the projects chosen by `pickFeatured` in `src/lib/featured.ts` (the first three for now). Look and copy rules are in `DESIGN.md`. Styles are in `src/styles/global.css`, including the print styles used for the resume.

## Regenerate the PDF

```
npm run pdf
```

This builds the site, prints `/resume/` with the installed Google Chrome (macOS path in `scripts/make-pdf.mjs`) and writes `public/Arnav-Kumar-Resume.pdf`. Commit the PDF. Run it again whenever the resume content or print styles change. GitHub's build does not regenerate it.

## Deploy

Pushing to `main` runs `.github/workflows/deploy.yml`, which builds the site and publishes `dist/` to GitHub Pages. In the repository settings, set Pages source to "GitHub Actions". The site URL in `astro.config.mjs` is `https://axnav.github.io` with no base path, so it fits a repository named `axnav.github.io` (or a custom domain). A repository with another name would be served under `/<name>/` and links would break.
