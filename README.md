# IMAGO Coding Challenge – Frontend Focus

This is my submission for the IMAGO challenge.  
I focused on a clean, usable *React* frontend with a lightweight backend proxy to the provided Elasticsearch server.

---

## Features
- Search by keyword (title, caption, description, keywords).
- Paginated loading (Load More button).
- Thumbnail display with fallback for missing images.
- Minimal backend proxy:
  - Keeps Elasticsearch credentials off the client.
  - Normalizes `db` and media ID values to valid thumbnail URLs.
  - Ignores SSL issues on the test server as per the brief.

---

## Tech Stack
*Frontend:* React 18, Vite, CSS Grid/Flexbox  
*Backend:* Node.js, Express, node-fetch  
*Other:* CORS, morgan (logging), dotenv (env config)

---

## How to Run Locally

*1. Backend*

cd backend
cp .env .env   
npm install
npm run dev

*1. FrontEnd*
cd ../frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
