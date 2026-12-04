<div align="center">
  <h1>G Priyadharsan — Portfolio</h1>
  <p><strong>An interactive 3D portfolio built with Next.js, React Three Fiber and Framer Motion.</strong></p>
</div>

---

## What's inside

| Section | What it does |
| --- | --- |
| **Hero** | A 3D avatar built from my actual photo: the cut-out is lifted into real depth (body volume + face mesh relief), so it turns with your cursor, breathes, materialises on load and ripples where you click. It stands on a glowing platform next to a holographic screen that cycles my featured repos; the camera dollies as you scroll. |
| **About** | Scroll-scrubbed bio text, count-up stats, a 3D tilt photo card, experience, education and highlights. |
| **Work** | Featured GitHub projects in a pinned, horizontally scrolling gallery of 3D tilt cards (stars, language and last push pulled live from the GitHub API, revalidated hourly). Click a card to open its case study: the problem, what it does, an animated architecture diagram with data flowing along each connection, and app screenshots in device frames. |
| **Stack** | A draggable 3D sphere of technologies around a distorted glowing core. |
| **Contact** | Web3Forms contact form with floating labels, magnetic buttons and links. |

Smooth scrolling is powered by **Lenis**; a custom cursor, scroll progress bar, film grain and an aurora background tie it together. Reduced-motion preferences are respected.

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

**Regenerating the avatar** (e.g. with a new photo): `scripts/make_avatar.py` segments the photo with MediaPipe, builds a depth map and writes `public/avatar/me-color.webp` + `me-depth.png`. See the docstring at the top of the script for dependencies and model downloads. The shader that renders it is `src/components/three/MeAvatar.tsx`.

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
