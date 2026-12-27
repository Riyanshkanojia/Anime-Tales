# Anime-tales

> **Every story deserves a verdict.**

A cinematic 3D anime discovery and community review platform built with **React + Vite**, **Three.js / React Three Fiber**, **GSAP**, **Motion**, the official **AniList GraphQL API**, and **Supabase**.

Instead of star ratings or inflated decimal scores, Anime-tales asks viewers to give every story one of four honest verdicts:

- **PERFECTION** (Purple) — Unforgettable craft. Essential viewing.
- **GO FOR IT** (Green) — Strongly recommended and well worth your time.
- **TIME PASS** (Yellow) — Enjoyable enough, with a few rough edges.
- **SKIP** (Red) — Hard to recommend. Better stories await.

---

## Features

- **Interactive 3D Hero Carousel** (`src/three/PosterCarousel.jsx`): Drag-to-rotate, click-to-focus, parallax, subtle lighting, atmospheric particles, DPR capped at `1.5`, and an automatic flat slider fallback (`src/three/SceneFallback.jsx`) if WebGL is unavailable or `prefers-reduced-motion` is enabled.
- **Real AniList Data** (`src/lib/anilist.js`): Resolves all 8 signature anime (*Fullmetal Alchemist: Brotherhood*, *Attack on Titan*, *Death Note*, *Demon Slayer*, *Jujutsu Kaisen*, *Frieren: Beyond Journey's End*, *Steins;Gate*, *One Piece*), live Trending Now, New This Season, detail pages, search, genre/year filters, and pagination with in-memory + `sessionStorage` caching.
- **Floating 3D Poster on Detail Pages** (`src/three/FloatingPoster.jsx`): Pointer-follow tilt with subtle floating motion and WebGL/reduced-motion fallback.
- **Four-Verdict Community Meter** (`src/components/verdict/VerdictMeter.jsx`): Database-backed percentages with zero-vote honest empty states.
- **Community Reviews & Spoiler Protection** (`src/components/reviews/ReviewSection.jsx`): One active verdict per user per anime (enforced in PostgreSQL with `UNIQUE(user_id, anime_id)`), create/edit/delete reviews, and click-to-reveal spoiler gates.
- **Personal Lists** (`/my-list`): Protected route with **Watchlist** and **Watched** collections synced to Supabase.
- **Combined Browse Filters** (`/browse`): Search, genre, release year, real community verdict filter, sort, URL search params, and pagination.

---

## Tech Stack

- **Frontend:** Vite, React 19, React Router, Vanilla CSS design tokens, Motion for React, Lucide Icons
- **3D & Motion:** Three.js, React Three Fiber, Drei, GSAP + ScrollTrigger
- **Data:** AniList GraphQL API (`https://graphql.anilist.co`)
- **Backend:** Supabase Auth, PostgreSQL, Row Level Security (RLS), RPC verdict aggregation

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and add your **public** Supabase keys (never add your `service_role` key to frontend code):

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

> **Note:** The app runs cleanly even before Supabase is configured — AniList discovery, 3D scenes, and navigation work immediately, while verdicts, reviews, and lists display honest empty/setup states until `.env` is connected.

### 3. Apply the Supabase database migration

Open your Supabase project's **SQL Editor** and run the contents of:

```
supabase/migrations/001_initial_schema.sql
```

This creates:
- `profiles` (with auto-creation trigger on signup)
- `anime_votes` (with `UNIQUE(user_id, anime_id)`)
- `reviews` (with spoiler flag and ownership constraints)
- `user_lists` (`watchlist` / `watched`)
- Row Level Security (RLS) policies on every table
- Server-side aggregation view & RPCs (`anime_verdict_stats`, `get_anime_verdict_stats`, `get_batch_verdict_stats`, `get_top_perfection_anime`)

---

## Scripts

```bash
# Development server
npm run dev

# Lint check
npm run lint

# Production build
npm run build

# Preview production build
npm run preview
```

---

## Deployment

Anime-tales builds as a static SPA into `dist/`. Deploy to Vercel, Netlify, or Cloudflare Pages with:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- Configure SPA fallback rewrites so routes like `/browse`, `/anime/:id`, and `/my-list` serve `index.html`.

---

## Attribution

Official anime metadata, posters, and banners are provided by [AniList](https://anilist.co).
