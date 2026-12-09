# The Taj Mahal Palace, Mumbai — 360° Heritage Experience

An interactive, scroll-choreographed 3D, 360° panorama, and AI-assisted architectural showcase of **The Taj Mahal Palace, Mumbai** (est. 1903), engineered with **React 19**, **TypeScript**, **Three.js**, **Custom GLSL Shaders**, **GSAP ScrollTrigger**, **Express 5**, **Groq AI**, and **Tailwind CSS v4**.

Created by **Prithviraj**.

<p align="center">
  <img src="public/photos/hero-exterior.jpg" alt="The Taj Mahal Palace, Mumbai at dusk overlooking the Arabian Sea" width="100%" />
</p>

<p align="center">
  <strong>Scroll-Driven 3D WebGL</strong> • <strong>Custom GLSL Shaders</strong> • <strong>Groq-Powered Taj AI Bot</strong> • <strong>Code-Split Architecture</strong> • <strong>Vitest & Playwright Tested</strong>
</p>

---

## Visual Tour Showcase

### Interactive 360° Panoramas (Three.js + Custom GLSL Shader)

| Seafront & Harbourfront 360° Panorama | Cantilevered Grand Staircase 360° Atrium |
| :---: | :---: |
| <img src="public/panos/pano-exterior-360.jpg" alt="Interactive 360° Waterfront Panorama of The Taj Mahal Palace and Taj Mahal Tower" width="100%" /> | <img src="public/panos/pano-staircase-360.jpg" alt="Interactive 360° Interior Panorama of the 1903 Grand Staircase and Central Dome" width="100%" /> |
| *Drag-to-orbit exterior view with projected 3D landmark beacons (`The 1903 Palace Wing`, `The Taj Mahal Tower`, `Arabian Sea Promenade`) and real-time `Daylight` / `Lanterns` GLSL lighting toggle.* | *Six-storey cantilevered atrium beneath the terracotta and azure cupola with `Jamsetji N. Tata` bust, `Central Dome Skylight`, and `Heritage Chandeliers` hotspots.* |

### Editorial Chapters & Palace Collections

| 1903 Heritage Arrival | Illuminated Jharokha Suites | Courtyard Fine Dining | Night Harbour Finale |
| :---: | :---: | :---: | :---: |
| <img src="public/assets/aistudio/image_fcf87f2e.png" alt="The Taj Mahal Palace 1903 Heritage Entrance" width="100%" /> | <img src="public/assets/aistudio/image_e983e701.png" alt="The Tata Suite and Carved Jharokha Balcony" width="100%" /> | <img src="public/assets/aistudio/image_f5324ee2.png" alt="Candlelit Courtyard and Poolside Fine Dining" width="100%" /> | <img src="public/assets/aistudio/image_968c5ae1.png" alt="The Taj Mahal Palace Illuminated Night Facade" width="100%" /> |
| *Chapter 3 · Grand Arrival* | *Chapter 5 · Palace Suites* | *Chapter 6 · Culinary Legacy* | *Chapter 7 · Harbour Finale* |

| Heritage Wing Courtyard Pool | Palace Art & Galleries |
| :---: | :---: |
| <img src="public/photos/pool-courtyard.jpg" alt="The Heritage Wing Courtyard Swimming Pool" width="100%" /> | <img src="public/photos/art-gallery.jpg" alt="Curated Palace Art and Galleries" width="100%" /> |
| *Palace Grounds · Private Courtyard Oasis & J Wellness Circle* | *Palace Grounds · Museum-Grade Indian Art & Antiques* |

---

## Key Features & Engineering Highlights

### 1. 7-Chapter Scroll Choreography
- Powered by **GSAP `ScrollTrigger`** & **`ScrollToPlugin`**, smoothly scrubbing progress `[0 → 1]` across **7 chronological chapters**:
  1. **Exterior** (`0.00`) — 1903 dusk facade & introductory hero.
  2. **360° Exterior** (`0.21`) — Interactive seafront spherical panorama.
  3. **Entrance** (`0.38`) — Heritage arrival beneath brass crests.
  4. **360° Palace** (`0.54`) — Cantilevered Grand Staircase spherical panorama.
  5. **Suites** (`0.68`) — Lobby Lounge & illuminated Jharokha suites.
  6. **Dining** (`0.84`) — Culinary courtyard showcase.
  7. **Reserve** (`0.96`) — Illuminated harbourfront night finale & booking desk.
- **Automatic Graceful Fallback**: Detects hardware WebGL support (`checkWebglSupport()`) and seamlessly renders full-bleed photographic chapters when WebGL is unavailable.

### 2. Custom WebGL Engine (`useTajWebGL.ts` + `panoramaShader.ts`)
- **Isolated Hook Lifecycle**: All Three.js scene setup, spherical projection, damped drag-to-orbit inertia, context-loss recovery, and software-GL detection live cleanly inside [`src/hooks/useTajWebGL.ts`](src/hooks/useTajWebGL.ts).
- **Custom GLSL Shader (`Daylight`, `Lanterns`, `Pond Ripple`, `Torch`)**:
  - Passes unmodified raw sRGB pixels (`THREE.NoColorSpace`) in **Daylight** mode (`uEraMix = 0`) and blends into warm **Lanterns** twilight (`uEraMix = 1`).
  - **WebGL Pond Ripple**: Clicking in `360°` scenes dispatches screen-space Fresnel wave refraction (`uRippleUv`, `uRippleAge`) across the sphere.
  - **Flashlight / Torch Mode**: Toggling **Torch** casts an interactive cursor-tracked golden architectural spotlight (`uFlashlight`, `uPointerUv`) across 360° domes/stairwells as well as the Finale night facade.
- **Interactive 3D Landmark Beacons**: Clicking any monument pin reveals expanded architectural history plus a direct **`Ask Taj AI Bot`** shortcut.
- **Keyboard 360° Controls & Telemetry**: Supports `Arrow` / `WASD` camera panning, `+` / `-` FOV zoom, and `R` look-reset. Append `?perf=1` to the URL for a live `FPS · DRAW · DPR` telemetry pill.

### 3. Signature Visual & Motion Effects (`ChapterEffects.tsx` & `StoryOverlays.tsx`)
- **Full-Screen 3D Glass Shatter**: Clicking Explore / Check Availability CTAs (*Explore Fine Dining*, *Explore Rooms & Suites*, *Pool & Heritage*, *Check Availability*) cracks the viewport radially from the button click into **20 3D tumbling photo-sliced glass shards** before unveiling the modal.
- **Liquid Glass**: Global SVG `<filter id="taj-liquid-glass">` (`feTurbulence` + `feDisplacementMap`) paired with `.liquid-glass` specular bevel HUD pills and modal tabs.
- **Follow Text**: Cursor-reactive `requestAnimationFrame` 3D perspective tilt (`perspective(1100px)`) and golden specular headline aura.
- **Pour Scroll & Sunset Scroll**: A velocity-stretched molten-gold vertical progress stream along the left seam (`Pour Scroll`) and an additive scroll-driven golden-hour horizon sheen (`Sunset Scroll`).
- **Silk Page (`Entrance`) & Photo Trail (`Suites`)**: Soft Canvas 2D liquid champagne-gold satin drapery veils responding to cursor motion in *Entrance*, and trailing archival Palace suite postcards gliding behind the pointer in *Suites*.
- **1903 Book Flip (`BookFlipChronicle.tsx`)**: An interactive 3D double-page leather-and-gold flipbook (`rotateY(-180deg)`, `perspective: 1800px`) inside `HeritageModal` (`1903 Book`).

### 4. 🤖 Taj AI Bot (Express 5 + Groq AI + Guardrails)
- **Groq Inference**: [`server/app.ts`](server/app.ts) integrates Groq Chat Completions (`openai/gpt-oss-120b` default, `@google/genai` secondary fallback, and deterministic offline heritage fallback) wrapped with **Zod** validation and per-IP rate limiting.
- **Website + Project Knowledge & Strict Guardrails**: Answers questions about *The Taj Mahal Palace, Mumbai*, verified landmarks, official Taj website link, and this project's tech stack/GitHub repository — while strictly rejecting unrelated off-topic questions (`"I don't know about that..."`) and gibberish/keyboard mashing.
- **Luxury Salon Drawer UI**: [`src/components/ConciergeDrawer.tsx`](src/components/ConciergeDrawer.tsx) features an Indo-Saracenic arch filigree header, animated emerald status meter, 2×2 **Quick Cards** grid, `🤖` crest & avatars, clickable links, auto-scroll, disabled input autocomplete (`autoComplete="off"`), in-session persistence, and tour/external navigation pills (`Fly to 360° Grand Staircase`, `Visit Official Taj Website`, `View GitHub Repository`).

### 5. Performance, Code-Splitting & Accessibility
- **Vite 8 / Rolldown Vendor Chunks**: Splits `react-vendor`, `three-vendor`, and `motion-vendor` in [`vite.config.ts`](vite.config.ts).
- **Lazy Boundaries**: [`HeritageModal.tsx`](src/components/HeritageModal.tsx) and [`ConciergeDrawer.tsx`](src/components/ConciergeDrawer.tsx) load on demand via `React.lazy` + `Suspense`, keeping the initial application entry chunk lightweight (`~68 kB`).
- **Accessible Modals**: Keyboard `Tab` focus trapping, `Escape` dismissal, focus restoration, and scroll isolation across modal collections (**Reservations**, **Suites**, **Fine Dining**, **Palace Grounds**, and **1903 Book**).

---

## Backend API Endpoints

Mounted automatically inside Vite dev/preview middleware (`vite.config.ts`) and available standalone on port `3001` (`npm run dev:api`):

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service status + `groqConfigured` & `geminiConfigured` booleans |
| `GET` | `/api/inquiries` | List recent priority stay hold records |
| `POST` | `/api/inquiries` | Validate stay dates (`checkOut > checkIn`) & create `TAJ-1903-XXXX` hold |
| `POST` | `/api/concierge` | Website-guarded **Taj AI Bot** endpoint powered by Groq (`openai/gpt-oss-120b`) |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8 (Rolldown) |
| **3D & Shaders** | Three.js, Custom GLSL `ShaderMaterial` |
| **Scroll & Motion** | GSAP (`ScrollTrigger`, `ScrollToPlugin`), Motion, Lucide React |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`), Cormorant Garamond, Plus Jakarta Sans, Red Hat Mono |
| **Backend & AI** | Express 5, Zod, Groq API (`openai/gpt-oss-120b`), `@google/genai`, `dotenv` |
| **Testing** | Vitest, Testing Library (`@testing-library/react`, `user-event`), jsdom, Playwright |

---

## Project Structure

```text
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts                # Vite + Rolldown chunks, Vitest config & /api middleware
├── playwright.config.ts          # Playwright E2E configuration
├── vercel.json                   # Vercel SPA + /api serverless rewrite configuration
├── .env.example                  # Environment variable template
├── api/
│   └── index.ts                  # Vercel serverless entry wrapping Express createApp()
├── server/
│   ├── app.ts                    # Express app, Zod validation, guardrails & Groq AI routes
│   └── index.ts                  # Standalone API entry point (port 3001)
├── e2e/
│   └── heritage.spec.ts          # Playwright end-to-end smoke test
├── public/
│   ├── assets/aistudio/          # Curated palace scene photography
│   ├── panos/                    # 360° equirectangular panoramas
│   └── photos/                   # Architectural, grounds & suite photography
└── src/
    ├── App.tsx                   # Scroll choreography, lazy modal/bot & WebGL fallback
    ├── main.tsx                  # React entry point
    ├── index.css                 # Tailwind v4 theme tokens & cinematic text utilities
    ├── data/
    │   └── tourData.ts           # Chapters, camera math, 3D hotspots & collections
    ├── engine/
    │   └── panoramaShader.ts     # Custom GLSL Daylight / Lanterns shader material
    ├── hooks/
    │   └── useTajWebGL.ts        # Three.js lifecycle, adaptive DPR, orbit & 3D projection
    ├── components/
    │   ├── Preloader.tsx         # Asset & WebGL readiness curtain
    │   ├── Taj3DStage.tsx        # 3D stage, Torch/Daylight controls, hotspots & Bot orb
    │   ├── ChapterEffects.tsx    # Sunset/Pour scroll, Silk satin veil, Photo trail & ripples
    │   ├── StoryOverlays.tsx     # Follow Text typography & full-screen 3D Glass Shatter
    │   ├── TourChrome.tsx        # Transparent adaptive top bar & mobile menu drawer
    │   ├── HeritageModal.tsx     # Reservations, Suites, Dining, Grounds & Book modal
    │   ├── BookFlipChronicle.tsx # 3D leather-and-gold double-page flipbook archive
    │   └── ConciergeDrawer.tsx   # Taj AI Bot salon drawer with Quick Cards & links
    └── test/
        ├── setup.ts              # Vitest + jsdom polyfills
        ├── tourData.test.ts      # Chapter blending & spherical geometry unit tests
        ├── HeritageModal.test.tsx# Modal tabs, validation & reservation API tests
        ├── ConciergeDrawer.test.tsx # Taj AI Bot scroll, autocomplete & persistence tests
        └── serverApi.test.ts     # Express API, Groq mock & guardrail integration tests
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ and **npm**

### 1. Install Dependencies
```powershell
npm install
```

### 2. Configure Environment (`.env`)
Copy `.env.example` to `.env` and add your Groq API key to enable live **Taj AI Bot** responses (without API keys, `/api/concierge` falls back safely to curated Taj responses):
```powershell
Copy-Item .env.example .env
```
```env
GROQ_API_KEY="YOUR_GROQ_API_KEY"
GROQ_MODEL="openai/gpt-oss-120b"
PORT=3001
```

### 3. Run Locally
```powershell
npm run dev       # Starts Vite frontend + mounted /api Express/Groq backend at http://localhost:3000
npm run dev:api   # Optional standalone Express API server on http://localhost:3001
```

### 4. Verification, Tests & Build
```powershell
npm run lint      # TypeScript type-checking (tsc --noEmit)
npm run test      # Run Vitest unit, React component & API integration suite (17 tests)
npm run build     # Build code-split production bundle to dist/
npm run preview   # Preview production build with mounted /api middleware
npm run test:e2e  # Run Playwright end-to-end suite (run `npx playwright install` first)
```

### 5. Deploy on Vercel (Single Full-Stack Project)
1. Import the GitHub repository into **Vercel** (Framework Preset: **Vite**).
2. Add `GROQ_API_KEY` and `GROQ_MODEL=openai/gpt-oss-120b` under **Project Settings → Environment Variables**.
3. Deploy — `vercel.json` automatically routes `/api/*` to [`api/index.ts`](api/index.ts) while serving `dist/` via Vercel's CDN.
