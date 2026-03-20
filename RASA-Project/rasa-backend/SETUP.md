# RASA Backend — Quick Setup

## Development
```bash
npm install
cp .env.example .env
# Fill in: MONGO_URI, JWT_SECRET, CLOUDINARY_*, CLIENT_URL
npm run seed    # creates admin + sample recipes
npm run dev     # starts on :5000
```

## Production Deploy (Render)
1. Push to GitHub
2. New Web Service → connect repo
3. Build: npm install | Start: npm start
4. Add env vars in Render dashboard

## Seed Admin Login
Email: ra@rasa.com
Password: rasa1234
