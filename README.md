# Du-Van Developers (Pty) Ltd — website

Single-page, scroll-driven site. No bundler, no build step: static HTML/CSS/JS
plus three CDN scripts (Lenis, GSAP, ScrollTrigger).

## Run

The frame sequence is fetched over HTTP, so `file://` will not work.

```
npx serve .
# or
python -m http.server 8000
```

## Structure

```
index.html          markup + inline SVG logo symbols
css/style.css       all styling; brand tokens at the top of the file
js/app.js           Lenis, canvas frame playback, section choreography
frames/             171 WebP frames (26fps, 1280px) from the source video
img/                project photography + img/hero-bg.jpg (hero background)
assets/             logo + favicon SVGs
```

There is **no build step and no framework** — no React, Next.js, Vite, Tailwind
or TypeScript. Anything contributed as a `.tsx` component needs porting to
vanilla markup/CSS/JS (the footer's hover wordmark is an example: see
`js/app.js` §15 and the `.tha-*` rules in the stylesheet).

## Configurable values

| What | Where |
|---|---|
| Social destinations | `SOCIAL_LINKS` in `js/app.js` §15 — set `href` to `"#"` to disable a channel |
| Hero background | replace `img/hero-bg.jpg` (any aspect; it is `object-fit: cover`) |
| Hero scrim strength | `.hero-bg__scrim` in `css/style.css` |
| Project totals | derived at runtime from `#completed-projects`; never hardcode |

## Design system

Every colour, font, spacing step, radius, shadow, breakpoint and motion
duration is transcribed from **Du-Van Digital Brand System v1.0 (2026)** §15
into `:root` in `css/style.css`. Change tokens there, not at call sites.

The logo is a vector rebuild per §02–03: red elliptical ring plus the `Du-Van`
wordmark as outlined Baloo 2 (800) paths. Ring and wordmark colours are driven
by the `--logo-ring` / `--logo-word` custom properties, which is how the
on-light, on-dark and monogram variants are produced from one symbol. The
monogram takes over below 1024px, honouring the 120px minimum-width rule.

## Content sourcing

All copy comes from `duvan-content-inventory.html` and the brand guide.
Nothing is invented. Project names are listed exactly as published; no client,
value, date, location or description has been added, because none is verified.
"Swaziland" has been replaced with "Eswatini" throughout.

The "In progress" register (Bhunu Mall, UNESWA, SASSCO, Central Bank) was
removed at the client's request, along with its count and status note. The four
names are still recorded in `duvan-content-inventory.html` if they need to come
back.

## Outstanding — client to supply

See the handover list. In short: per-project detail and photo captions,
mission/vision, leadership and history, safety and quality policy,
accreditations, street address for a map embed, confirmation of the three
phone numbers, and a server endpoint for the enquiry form (which currently
composes a `mailto:` to info@duvan.co.sz).
