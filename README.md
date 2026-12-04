<div align="center">
  <h1>G Priyadharsan — Portfolio</h1>
  <p><strong>An interactive 3D portfolio built with Next.js, React Three Fiber and Framer Motion.</strong></p>
</div>

---

## What's inside

| Section | What it does |
| --- | --- |
| **Hero** | A procedural 3D avatar (modelled on my photo: curly hair, rectangular glasses, beard, cream polo, watch) standing on a glowing platform, presenting a holographic screen that cycles my featured repos. The head and eyes follow your cursor, it blinks and breathes, and it waves when you click it. The camera dollies and the scene turns as you scroll. |
| **About** | Scroll-scrubbed bio text, count-up stats, a 3D tilt photo card, experience, education and highlights. |
| **Work** | Featured GitHub projects in a pinned, horizontally scrolling gallery of 3D tilt cards. Stars, primary language and last push are pulled live from the GitHub API (revalidated hourly), with a language-mix bar across all public repos. |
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
- `skills.ts` — tech stack groups (drives the marquee and the 3D sphere)

The avatar is in `src/components/three/Avatar.tsx`; colours at the top of the file match the reference photo.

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
