# RASA Frontend
### Next.js 14 + TypeScript + Tailwind CSS — by RA

---

## Setup

```bash
git clone <repo>
cd rasa-frontend
npm install
cp .env.local.example .env.local   # set your API URL
npm run dev                         # runs on :3000
```

**Environment Variables:**
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```
For production, set this to your Render backend URL.

---

## Project Structure

```
src/
├── app/                      Next.js App Router pages
│   ├── page.tsx              Home / Landing
│   ├── layout.tsx            Root layout (providers, navbar, toast)
│   ├── recipes/
│   │   ├── page.tsx          Recipe list with filters
│   │   └── [id]/page.tsx     Recipe detail (all 6 tabs)
│   ├── pantry/
│   │   └── page.tsx          Kitchen inventory manager
│   ├── diet/
│   │   └── page.tsx          Monthly diet planner
│   ├── social/
│   │   └── page.tsx          Social feed + explore
│   ├── search/
│   │   └── page.tsx          Search (recipes, ingredients, users, providers)
│   ├── profile/
│   │   └── [username]/page.tsx  User profile
│   ├── admin/
│   │   └── page.tsx          Admin dashboard (chef approvals)
│   └── auth/
│       ├── login/page.tsx
│       ├── register/page.tsx
│       └── settings/page.tsx
├── components/
│   ├── layout/Navbar.tsx     Fixed navbar with search, auth, notifications
│   └── recipe/RecipeCard.tsx Recipe card component
├── lib/
│   └── api.ts                All API calls (axios + interceptors)
├── store/
│   └── authStore.ts          Zustand auth state (persisted)
├── types/
│   └── index.ts              Full TypeScript types for all entities
└── styles/
    └── globals.css           RASA design system (Tailwind + custom classes)
```

---

## Pages & Features

### Home (`/`)
- Hero with animated rings and vision quote
- Trending recipes this week
- Recent recipes
- Mission section

### Recipes (`/recipes`)
- Filter sidebar: cuisine, diet, category, time, calories, sort
- Grid with pagination
- Full-text search integration

### Recipe Detail (`/recipes/:id`)
- **6 tabs:**
  1. Ingredients & Cost — person scaler, spice level toggle, "have at home" checkboxes, two cost totals (full vs shopping), substitutions
  2. Diet Calculator — donut chart, 4 macros, portion scaler, diet badges
  3. Method & Timers — step-by-step with per-step countdown timers
  4. Video — YouTube embed
  5. Reviews — star ratings with distribution
  6. Find / Request — raise a demand request

### Pantry Manager (`/pantry`)
- Full ingredient inventory
- Category filter + search
- Add/edit/delete items
- Low stock and expiry alerts
- Auto-generate shopping list
- Restock button

### Diet Planner (`/diet`)
- Create monthly plans (7–90 days)
- Mini calendar view with colour-coded days
- Per-day 4-meal slots (breakfast, lunch, dinner, snack)
- Recipe search + link to meal
- Mark meals complete, track adherence %
- Daily nutrition totals vs goals

### Social Feed (`/social`)
- Following feed + Explore tab
- Like posts, create posts
- Linked recipe cards

### Search (`/search`)
- 4 search modes: Recipes, By Ingredients, Chefs, Providers
- Advanced filter panel (recipes mode)
- Ingredient match scoring with `canMakeNow` flag and match %

### Profile (`/profile/:username`)
- Avatar, bio, follower/following counts
- Own profile: edit modal, preferences display
- Tabs: Recipes, Posts grid, Saved recipes
- Follow/unfollow button

### Settings (`/auth/settings`)
- Dietary preferences (diet type, spice level, allergies, cuisines)
- Health goals (calories, protein, carbs, fat, goal type)
- Password change

### Admin (`/admin`)
- Overview stats
- Chef verification queue
- Approve / reject with reason

---

## Design System

All design tokens defined in `globals.css` as Tailwind utilities:

| Class | Use |
|---|---|
| `btn-primary` | Saffron filled button |
| `btn-secondary` | Saffron outlined button |
| `btn-ghost` | Text-only button |
| `card` | Dark ash surface |
| `card-hover` | Hover lift + border |
| `input-base` | Dark input field |
| `input-label` | Uppercase tracking label |
| `section-label` | Saffron section prefix |
| `section-title` | Serif heading |
| `badge` | Saffron outlined tag |
| `badge-green` | Teal outlined tag |
| `badge-solid` | Saffron filled tag |
| `divider` | Gradient divider line |
| `tab-btn` | Tab button |
| `tab-btn-active` | Active tab state |
| `stat-block` | Metric block |
| `skeleton` | Loading placeholder |

**Fonts:** Fraunces (display), Cormorant Garamond (serif body), DM Mono (UI)
**Colors:** Saffron `#E8660A`, Turmeric `#D4A017`, Coal `#1A1007`, Ash `#2C2215`

---

## Deployment → Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variable in Vercel dashboard:
NEXT_PUBLIC_API_URL=https://rasa-backend.onrender.com/api
```

Or connect your GitHub repo to Vercel for automatic deploys on push.

---

## State Management

- **Zustand** — auth state (user, token, isAuthenticated) — persisted to localStorage
- **TanStack Query** — all server data fetching, caching, and mutations
- No Redux needed — Zustand handles the small global state, React Query handles everything server-side

---

*RASA Frontend v1.0 — by RA*
