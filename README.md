# Abby Rayne Stovall — Portfolio

Personal portfolio site, live at [araynestovall.github.io/RaynesPortfolio](https://araynestovall.github.io/RaynesPortfolio/).

## Stack

Single-file static site. No build step, no framework, no dependencies.

- `index.html` — everything: markup, `<style>`, and `<script>` all live in this one file
- Fonts loaded from Google Fonts (Newsreader, IBM Plex Sans, IBM Plex Mono)
- Deployed via GitHub Pages, auto-builds from `main`

## Structure

```
index.html       all markup, CSS, and JS
media/           images, video, résumé PDF
robots.txt
sitemap.xml
```

Theming is driven by CSS custom properties in `:root`, with a `:root[data-theme="dark"]` block overriding the same variables for dark mode. The site starts from the visitor's OS setting, and the button in the nav overrides it; the choice is saved in `localStorage`. A small script in `<head>` sets `data-theme` before the first paint and fires `themechange`, which the scenery scripts listen for.

## Editing

Open `index.html` in a browser to preview locally, no server needed. Since it's a single file, most changes are just editing markup or the `:root`/dark-mode variable blocks directly.

A few things worth knowing before making changes:

- **Check both color schemes.** Any CSS change should be checked in both light and dark mode (with the button in the nav), since they share selectors but diverge on custom-property values.
- **`media/og-image.jpg` and `media/gaugecalc-card.png` are static images, not CSS-driven.** If the color palette changes or gaugeCalc gets a new preview card, these won't update on their own and need to be replaced manually.
- **Media sizing.** Images and videos use explicit `width`/`height` attributes to prevent layout shift, paired with `height:auto` in CSS. Dropping the CSS `height:auto` while keeping the HTML attributes will distort the image.

## Deployment

Push to `main` and GitHub Pages rebuilds automatically. No manual deploy step.
