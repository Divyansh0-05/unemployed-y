# Unemployed on Earth

## Run locally (no setup needed, data stays in memory)
    npm install
    npm run dev

## Go live
1. Create a free project at supabase.com, open SQL Editor, run `supabase/schema.sql`.
2. Copy `.env.example` to `.env.local` and fill it in.
3. Push to GitHub, import the repo on vercel.com, add the same 3 env variables, deploy.

## Moderation
Supabase -> Table Editor -> posts -> set `hidden` to true. Check it daily after you post on X.

## Notes
- Hiring list: latest 10 YC startup job posts from Hacker News, cached for 1 hour.
- The number counts each browser once (a cookie marks it as counted; clearing cookies or private windows count again).
- Background picture: `public/meadow.webp`.
