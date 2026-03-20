# RASA Frontend — Quick Setup

## Development
```bash
npm install
cp .env.local.example .env.local
# Edit .env.local and set NEXT_PUBLIC_API_URL=http://localhost:5000/api
npm run dev
# Opens at http://localhost:3000
```

## Production Deploy (Vercel)
```bash
npm i -g vercel
vercel
# Set env var in Vercel dashboard:
# NEXT_PUBLIC_API_URL=https://your-render-backend.onrender.com/api
```

## Seed Admin Account
After running backend seed: ra@rasa.com / rasa1234
