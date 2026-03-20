# RASA — Global Culinary Ecosystem
### by RA

> "Ena ann ek, ena man ek" — Whose food is equal, their mind is equal

---

## What is RASA?

RASA is a full-stack production-grade culinary platform built on the MERN stack. It combines:
- Recipe discovery with spice level customization and nutrition calculation
- Social features (posts, shorts, follow, feed)
- Kitchen inventory management with expiry + low-stock alerts
- Monthly diet planning with adherence tracking
- Global provider network with demand-driven request system
- Chef verification system
- Admin dashboard with analytics

---

## Project Structure

```
RASA-Project/
├── rasa-backend/     Node.js + Express + MongoDB API
└── rasa-frontend/    Next.js 14 + TypeScript + Tailwind CSS
```

---

## Quick Start

### 1. Start the Backend

```bash
cd rasa-backend
npm install
cp .env.example .env       # fill in your values
npm run seed               # creates admin user + sample recipes
npm run dev                # API runs on http://localhost:5000
```

**Required .env values:**
```
MONGO_URI=mongodb+srv://...      # MongoDB Atlas connection string
JWT_SECRET=your_long_secret      # any random long string
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
CLIENT_URL=http://localhost:3000
```

**Seed admin credentials:**
- Email: `ra@rasa.com`
- Password: `rasa1234`

### 2. Start the Frontend

```bash
cd rasa-frontend
npm install
cp .env.local.example .env.local   # set API URL
npm run dev                         # app runs on http://localhost:3000
```

**.env.local:**
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, React, TypeScript, Tailwind CSS |
| State | Zustand (auth), TanStack Query (server data) |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| Images | Cloudinary |
| Charts | Chart.js + react-chartjs-2 |
| Deploy FE | Vercel |
| Deploy BE | Render |
| DB Host | MongoDB Atlas |

---

## Backend — API Modules (65+ endpoints)

| Module | Routes |
|---|---|
| `/api/auth` | Register, login, profile, notifications |
| `/api/recipes` | CRUD, scaling, spice level, pantry-check, ratings |
| `/api/pantry` | Inventory, deduct (2-step), shopping list, expiry alerts |
| `/api/diet-plans` | Monthly planner, meals, nutrition, adherence |
| `/api/social` | Feed, explore, posts, follow, likes, comments |
| `/api/providers` | Profile, recipe linking, request system |
| `/api/chef` | Apply, admin approve/reject, verified chefs |
| `/api/search` | Global, recipes, by-ingredients, trending, autocomplete |
| `/api/admin` | Stats, analytics, user management |
| `/api/gamification` | Badges, leaderboard, cooking streaks |

---

## Frontend — Pages (20 pages)

| Page | Path |
|---|---|
| Home | `/` |
| Recipes List | `/recipes` |
| Recipe Detail | `/recipes/:id` |
| Create Recipe | `/recipes/create` |
| Pantry Manager | `/pantry` |
| Diet Planner | `/diet` |
| Social Feed | `/social` |
| Search | `/search` |
| Profile | `/profile/:username` |
| Notifications | `/notifications` |
| Provider Dashboard | `/provider` |
| Chef Apply | `/chef/apply` |
| Login | `/auth/login` |
| Register | `/auth/register` |
| Settings | `/auth/settings` |
| Admin Dashboard | `/admin` |

---

## Deployment

### Backend → Render (free tier)
1. Push `rasa-backend` to GitHub
2. Render → New Web Service → connect repo
3. Set all `.env` values in Render dashboard
4. Your API: `https://rasa-backend.onrender.com`

### Database → MongoDB Atlas (free tier)
1. Create free cluster at mongodb.com/atlas
2. Create DB user, allow `0.0.0.0/0` access
3. Copy connection string → `MONGO_URI` in Render

### Images → Cloudinary (free tier)
1. Sign up at cloudinary.com
2. Copy Cloud Name, API Key, Secret → Render env vars

### Frontend → Vercel (free tier)
1. Push `rasa-frontend` to GitHub
2. Connect to Vercel, set:
   ```
   NEXT_PUBLIC_API_URL=https://rasa-backend.onrender.com/api
   ```
3. Your app: `https://rasa.vercel.app`

---

## Vision

> "Cultural coherence in society, across the globe."

RASA is the first testing ground — a living laboratory for understanding multi-domain platform architecture. The recipe ecosystem is Phase 1. Future phases extend the same modular architecture to other industries (automotive, real estate, gaming) and eventually a master platform engine.

---

*RASA v1.0 — by RA*
