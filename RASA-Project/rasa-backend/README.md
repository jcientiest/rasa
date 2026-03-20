# RASA Backend API
### Node.js + Express + MongoDB — by RA

---

## Setup

```bash
git clone <repo>
cd rasa-backend
npm install
cp .env.example .env      # fill in your values
npm run seed              # seed sample recipes + admin user
npm run dev               # start dev server on :5000
```

**Admin login after seed:**
- Email: `ra@rasa.com`
- Password: `rasa1234`

---

## Environment Variables

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random string for signing tokens |
| `JWT_EXPIRES_IN` | e.g. `30d` |
| `CLOUDINARY_*` | Cloudinary credentials for image upload |
| `CLIENT_URL` | Frontend URL for CORS |

---

## Authentication

All protected routes require:
```
Authorization: Bearer <token>
```
Token is returned on login/register.

---

## API Reference

### AUTH  `/api/auth`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | — | Register new user |
| POST | `/login` | — | Login, returns JWT |
| GET | `/me` | ✅ | Get current user profile |
| PUT | `/update-profile` | ✅ | Update name, bio, preferences, health goals, avatar |
| PUT | `/change-password` | ✅ | Change password |
| GET | `/notifications` | ✅ | Get user notifications (last 50) |
| PUT | `/notifications/read` | ✅ | Mark all notifications as read |

**Register body:**
```json
{ "name": "RA", "username": "ra_rasa", "email": "ra@rasa.com", "password": "rasa1234" }
```

**Update profile body (any combination):**
```json
{
  "bio": "Chef & platform builder",
  "preferences": {
    "dietType": "vegetarian",
    "spiceLevel": "spicy",
    "cuisines": ["Indian", "Lebanese"]
  },
  "healthGoals": {
    "dailyCalories": 1800,
    "proteinTarget": 80,
    "goal": "gainMuscle"
  }
}
```

---

### RECIPES  `/api/recipes`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | — | List recipes with filters |
| GET | `/:id` | — | Full recipe detail with scaling |
| POST | `/` | ✅ | Create recipe (multipart with coverImage) |
| PUT | `/:id` | ✅ | Update recipe |
| DELETE | `/:id` | ✅ | Delete recipe |
| POST | `/:id/like` | ✅ | Toggle like |
| POST | `/:id/save` | ✅ | Toggle save to profile |
| GET | `/:id/pantry-check` | ✅ | Compare ingredients vs pantry |

**GET / query params:**
```
?page=1&limit=12
&cuisine=Indian
&dietType=vegan,vegetarian
&category=breakfast
&difficulty=easy
&search=dal
&minCalories=100&maxCalories=400
&sort=-ratingsAvg
```

**GET /:id query params (scaling + spice level):**
```
?persons=4&spiceLevel=spicy
```
Returns scaled ingredient quantities, scaled prices, scaled nutrition,
and spice level notes automatically.

**GET /:id/pantry-check:**
Compares scaled recipe ingredients against user's pantry.
Returns: hasEnough, missing qty, shopping cost for missing items.

---

### PANTRY  `/api/pantry`  🔒 All routes protected

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Get user pantry (filter: category, isLow, isExpired, search) |
| POST | `/` | Add single pantry item |
| POST | `/bulk` | Add/update multiple items at once |
| PUT | `/:id` | Update item |
| PUT | `/:id/restock` | Add quantity to existing item |
| DELETE | `/:id` | Remove item |
| POST | `/deduct` | Deduct ingredients after cooking (with confirmation flow) |
| GET | `/shopping-list` | Auto-generate shopping list from low/expired items |
| GET | `/expiry-alerts` | Items expiring within N days (default 7) |

**Add pantry item:**
```json
{
  "name": "Yellow Lentils",
  "category": "grain",
  "quantity": 500,
  "unit": "g",
  "lowStockThreshold": 100,
  "preferredQty": 500,
  "expiryDate": "2025-06-01",
  "expiryAlertDays": 5
}
```

**Deduct ingredients (2-step confirmation):**
```json
Step 1 — Preview:
{ "ingredients": [{"name": "Yellow Lentils", "qty": 200, "unit": "g"}], "confirmed": false }
→ Returns preview with before/after quantities, willGoLow flags

Step 2 — Apply:
{ "ingredients": [...same...], "confirmed": true }
→ Applies deductions, fires low-stock notifications
```

**Bulk add (from recipe ingredients):**
```json
{
  "items": [
    { "name": "Garlic", "quantity": 10, "unit": "cloves", "category": "produce" },
    { "name": "Ghee",   "quantity": 500, "unit": "ml",    "category": "oil" }
  ]
}
```

---

### DIET PLANS  `/api/diet-plans`  🔒 All routes protected

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List user's plans |
| POST | `/` | Create new plan |
| GET | `/:id` | Full plan with all days and meals |
| GET | `/:id/summary` | Nutrition summary + weekly breakdown |
| PUT | `/:id/meal` | Add or update a meal in a day |
| PUT | `/:id/meal/complete` | Toggle meal as completed |
| DELETE | `/:id/meal` | Remove a meal from a day |
| DELETE | `/:id` | Delete entire plan |

**Create plan:**
```json
{
  "title": "March 2025 — High Protein",
  "startDate": "2025-03-01",
  "duration": 30
}
```
Goals are automatically copied from user's health goals profile.

**Set meal in a day:**
```json
{
  "dayNumber": 5,
  "mealType": "lunch",
  "recipeId": "65f3a...",
  "servings": 2,
  "spiceLevel": "medium"
}
```
Nutrition (calories, protein, carbs, fat) is automatically
pulled from the recipe and scaled to servings.

**Custom meal (no recipe):**
```json
{
  "dayNumber": 5,
  "mealType": "snack",
  "customMeal": "Greek yogurt with berries",
  "servings": 1
}
```

---

### SOCIAL  `/api/social`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/follow/:userId` | ✅ | Toggle follow/unfollow |
| GET | `/followers/:userId` | — | Get user followers |
| GET | `/following/:userId` | — | Get user following |
| GET | `/feed` | ✅ | Posts from followed users |
| GET | `/explore` | — | Trending posts (non-followers) |
| POST | `/posts` | ✅ | Create post/short (multipart with images[]) |
| GET | `/posts/:id` | — | Get single post |
| DELETE | `/posts/:id` | ✅ | Delete post |
| POST | `/posts/:id/like` | ✅ | Toggle like |
| GET | `/profile/:username/posts` | — | User's public posts |
| POST | `/comments` | ✅ | Add comment to recipe or post |
| GET | `/comments/:refType/:refId` | — | Get comments with nested replies |
| DELETE | `/comments/:id` | ✅ | Delete comment |

**Create post:**
```
POST /api/social/posts  (multipart/form-data)
Fields: caption, type (post|short|story), linkedRecipe?, tags?
Files:  images[] (up to 5)
```

**Add comment:**
```json
{
  "content": "This recipe changed my life.",
  "refType": "Recipe",
  "refId": "65f3a...",
  "parentComment": null
}
```
For reply: set `parentComment` to parent comment's `_id`.

---

## Notifications

Automatically triggered for:
- `follow` — someone follows you
- `like` — someone likes your recipe or post
- `comment` — someone comments on your content
- `lowStock` — pantry item falls below threshold (real-time on deduct + daily cron)
- `expiry` — item expiring within personal alertDays threshold (daily cron at 8AM)
- `chefVerified` — chef verification approved by admin

---

## Project Structure

```
rasa-backend/
├── src/
│   ├── config/
│   │   ├── db.js              MongoDB connection
│   │   └── cloudinary.js      Image upload config
│   ├── middleware/
│   │   ├── auth.js            JWT protect, restrictTo, optionalAuth
│   │   └── error.js           Global error handler + asyncHandler
│   ├── models/
│   │   ├── User.js            Users, social, preferences, health goals
│   │   ├── Recipe.js          Recipes, spice variants, nutrition
│   │   ├── PantryItem.js      Kitchen inventory
│   │   ├── DietPlan.js        Monthly diet planner
│   │   ├── Post.js            Social posts, shorts, stories
│   │   └── Comment.js         Comments + nested replies
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── recipeController.js
│   │   ├── pantryController.js
│   │   ├── dietPlanController.js
│   │   └── socialController.js
│   ├── routes/
│   │   └── index.js           All routes mounted
│   ├── utils/
│   │   ├── cron.js            Daily expiry + low-stock alerts
│   │   └── seed.js            Sample data seeder
│   └── server.js              Entry point
├── .env.example
├── package.json
└── README.md
```

---

## Key Design Decisions

**Spice level system** — Each ingredient stores `spiceVariants` with qty overrides
per level (mild/medium/spicy). The recipe controller applies these when scaling,
returning the full adjusted ingredient list in one API call.

**Pantry deduction confirmation flow** — POST `/pantry/deduct` with `confirmed: false`
returns a preview. The frontend shows it to the user. On confirm, same endpoint
with `confirmed: true` applies changes and fires notifications.

**Pantry-check on recipe** — GET `/recipes/:id/pantry-check?persons=4` compares
scaled recipe ingredients against the user's pantry in real time, returns
missing quantities and shopping cost. Frontend can pre-fill "have at home"
checkboxes automatically from this.

**Diet plan nutrition** — When a recipe is added to a day, nutrition is scaled
and stored on the meal slot. This means plan summaries are fast (no joins needed).
Day totals and adherence % are recalculated on every meal change.

---

*RASA Backend v1.0 — Built by RA*

---

## New Modules (v2 — Complete Backend)

### RATINGS  `/api/recipes/:id/ratings`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/recipes/:id/ratings` | — | List ratings with distribution + sub-rating averages |
| GET | `/api/recipes/:id/ratings/mine` | ✅ | Get your own rating |
| POST | `/api/recipes/:id/ratings` | ✅ | Add or update rating (upsert) |
| DELETE | `/api/recipes/:id/ratings` | ✅ | Remove your rating |

**Rate a recipe:**
```json
{
  "overall": 5,
  "taste": 5,
  "difficulty": 3,
  "costAccuracy": 4,
  "review": "Absolutely incredible. The tadka technique is the secret."
}
```

---

### PROVIDERS  `/api/providers`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/` | ✅ | Create provider profile |
| GET | `/me` | ✅ | Get your provider profile |
| PUT | `/me` | ✅ | Update provider profile |
| GET | `/:id` | — | Public provider profile |
| POST | `/me/recipes/:recipeId` | ✅ | Toggle recipe link |
| GET | `/for-recipe/:recipeId` | — | Find providers for a recipe (filter: city, country, lat, lng, radius) |
| POST | `/requests` | ✅ | Raise a request |
| GET | `/requests/mine` | ✅ | Your requests with responses |
| GET | `/requests/incoming` | ✅ (provider) | Requests in your city for your recipes |
| POST | `/requests/:id/respond` | ✅ (provider) | Respond to a request |
| PUT | `/requests/:id/accept/:responseId` | ✅ | Accept a provider response |
| DELETE | `/requests/:id` | ✅ | Cancel your request |

**Create provider profile:**
```json
{
  "name": "Maa Ki Dal",
  "type": "restaurant",
  "location": { "city": "Delhi", "country": "India" },
  "services": { "dineIn": true, "delivery": true },
  "cuisines": ["Indian", "Punjabi"],
  "deliveryRadiusKm": 15
}
```

**Raise a request:**
```json
{
  "recipe": "65f3a...",
  "location": { "city": "Berlin", "country": "Germany" },
  "serviceType": "delivery",
  "servings": 2,
  "spiceLevel": "medium",
  "dietaryNotes": "No onion or garlic please",
  "budget": 800
}
```

---

### CHEF VERIFICATION  `/api/chef`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/verified` | — | List all verified chefs |
| GET | `/status` | ✅ | Your verification status |
| POST | `/apply` | ✅ | Apply for verification |
| GET | `/applications` | ✅ admin | Pending applications |
| PUT | `/applications/:userId/approve` | ✅ admin | Approve chef |
| PUT | `/applications/:userId/reject` | ✅ admin | Reject with reason |

**Apply:**
```json
{
  "specialties": ["Punjabi", "Mughlai"],
  "experience": "5 years professional kitchen",
  "certifications": ["FSSAI Certified"],
  "bio": "Head chef at Punjabi Tadka for 5 years"
}
```

---

### SEARCH  `/api/search`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/?q=dal` | — | Global search across recipes, users, providers |
| GET | `/recipes` | — | Advanced recipe search with all filters |
| GET | `/ingredients?ingredients=tomato,onion,egg` | — | Find recipes by available ingredients |
| GET | `/trending` | — | Trending recipes this week |
| GET | `/suggestions?q=dal` | — | Autocomplete suggestions |

**Advanced recipe search query params:**
```
?q=dal
&cuisine=Indian
&dietType=vegetarian,glutenFree
&category=dinner
&difficulty=easy
&minCalories=200&maxCalories=400
&minProtein=10
&maxTime=30
&spiceLevel=medium
&sort=-ratingsAvg
&page=1&limit=12
```

**Ingredient-based search:**
```
GET /api/search/ingredients?ingredients=tomato,onion,egg,garlic&matchType=any
```
Returns recipes scored by how many of your ingredients they use,
with `matchPercent`, `missingItems`, and `canMakeNow` flag.

---

## Deployment

### Backend → Render (Free tier)
1. Push code to GitHub
2. Go to render.com → New Web Service → connect repo
3. Build: `npm install` · Start: `npm start`
4. Add environment variables in Render dashboard
5. Your API will be at `https://rasa-backend.onrender.com`

### Database → MongoDB Atlas (Free tier)
1. Create cluster at mongodb.com/atlas
2. Create DB user, whitelist `0.0.0.0/0`
3. Copy connection string → set as `MONGO_URI` in Render

### Images → Cloudinary (Free tier)
1. Sign up at cloudinary.com
2. Copy Cloud Name, API Key, API Secret → set in Render

### Frontend → Vercel (Session 2)
Next.js frontend will deploy to Vercel.
Set `CLIENT_URL` in Render to your Vercel URL for CORS.

---
*RASA Backend v2.0 — Complete · by RA*
