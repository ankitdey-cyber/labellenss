# LabelLens

Understand what you buy. LabelLens scans food and cosmetic labels, compares products,
checks meal photos and builds 7-day meal plans, using Google Gemini on the server.

## Features

- **Product Label Scanner**: OCR, ingredient explanations and personal allergen alerts
- **Product Comparison**: side-by-side nutrition and ingredients for two saved scans
- **Scan History** and **User Profile** (language, avoid list, notes), stored in the browser
- **AI Meal Checker**: estimates nutrition from a meal photo
- **AI Diet Planner**: a personalised 7-day plan with a grocery list
- **Diabetes-Friendly Meal Planner**: a 7-day plan with estimated carbohydrates per meal and
  optional clinician carb targets. This is general guidance, not medical advice.

English, Bengali and Hindi are supported.

## Setup

Requires Node.js 22.18 or newer.

```bash
npm install
cp .env.example .env   # then put your Gemini API key in .env
npm run dev            # http://localhost:3000
```

`GEMINI_API_KEY` is read only by `server.ts`. It is never sent to the browser.
Never commit `.env`. It is excluded by `.gitignore`.

Optional: set `GEMINI_MODEL` in `.env` to try a specific model first.
The server falls back through a list of models if one is unavailable.

## Production

```bash
npm run build   # builds the frontend into dist/
npm start       # serves dist/ and the /api routes
```

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Express + Vite dev server |
| `npm run build` | Production frontend build |
| `npm start` | Production server (serves `dist/`) |
| `npm run lint` | TypeScript type check |
| `npm run clean` | Removes `dist/` |
