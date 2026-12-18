<div align="center">
  <h1>G Priyadharsan — Portfolio</h1>
  <p><strong>An interactive 3D portfolio built with Next.js, React Three Fiber and Framer Motion.</strong></p>
</div>

---

## What's inside

| Section | What it does |
| --- | --- |
| **Hero** | Your ship for the journey: a small 3D spacecraft built in code. Move the cursor to steer it (it banks into turns), click to fire the boosters (exhaust flares, stars streak past, the lens widens), and scroll to tip its nose down toward Earth. |
| **About** | Scroll-scrubbed bio text, count-up stats, a 3D tilt photo card, experience, education and highlights. |
| **Work** | Featured GitHub projects in a pinned, horizontally scrolling gallery of 3D tilt cards (stars, language and last push pulled live from the GitHub API, revalidated hourly). Click a card to open its case study: the problem, what it does, an animated architecture diagram with data flowing along each connection, and app screenshots in device frames. |
| **Stack** | A draggable 3D sphere of technologies around a distorted glowing core. |
| **Contact** | Web3Forms contact form with floating labels, magnetic buttons and links. |

Smooth scrolling is powered by **Lenis**; a custom cursor, scroll progress bar, film grain and an aurora background tie it together. Reduced-motion preferences are respected.

## Space-to-Earth journey

As you scroll, a full-screen Three.js scene behind the page flies the camera from deep space to the ground above Chennai, one stage per section:

| Section | Stage | Altitude |
| --- | --- | --- |
| Home | Deep space | ~360,000 km |
| About | Lunar flyby | ~154,000 km |
| Work | Low Earth orbit (with a satellite) | ~10,000 km |
| Stack | Atmospheric entry (re-entry plasma) | ~2,900 km |
| Contact | Pre-dawn above Chennai, city lights on | ~1,150 km |

- Code: `src/components/journey/`. `path.ts` holds the flight path, Earth orientation and sun position. `SpaceScene.tsx` holds the scene. `Journey.tsx` holds the HUD, including clickable waypoints on wide screens.
- The camera shake and plasma are turned off when the user prefers reduced motion. Phones and low-core devices get fewer particles and a lower resolution.
- The Earth textures in `public/space/` are NASA Blue Marble / Black Marble imagery, taken from the examples of the MIT-licensed `three-globe` package. See `public/space/CREDITS.txt`.

## Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **3D:** three.js, @react-three/fiber, @react-three/drei
- **Motion:** Framer Motion, Lenis
- **Styling:** Tailwind CSS v4 — "golden hour" palette (dusk ink, amber, coral, periwinkle)
- **Type:** Syne (display), Manrope (body), JetBrains Mono (labels)

## Editing content

All content lives in `src/data/`:

- `profile.ts` — name, bio, stats, experience, education, links
- `projects.ts` — featured repos (the GitHub API fills in stars/language/last push)
- `projectDetails.ts` — case-study content per repo: problem, highlights, architecture diagram (nodes on a column/row grid + edges) and screenshots
- `skills.ts` — tech stack groups (drives the marquee and the 3D sphere)

**Adding screenshots to a project:** drop images into `public/projects/<repo>/` and list them under that repo's `shots` in `projectDetails.ts` (`device` is `desktop`, `mobile` or `terminal`).


## Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_WEB3FORMS_KEY` | yes, for the contact form | Web3Forms access key |
| `GITHUB_TOKEN` | no | Raises the GitHub API rate limit for the hourly stats refresh |

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Production build: `npm run build && npm start`.
