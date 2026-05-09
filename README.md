# Art Collection Explorer

A full-stack web application that allows users to search artworks from multiple museum APIs, view detailed information, explore artist biographies, and save favorites.

## Live Demo

<https://art-explorer-810901388556.us-central1.run.app>

---

## Features

- Search across multiple APIs:
  - Metropolitan Museum of Art (Met)
  - Harvard Art Museums

- Detailed Artwork View:
  - Overview (image, artist, date, medium, dimensions)
  - Artist biography (Wikipedia)
  - Related works by the same artist
  - Museum location with interactive map (Leaflet.js)

- Favorites System:
  - Add and remove artworks
  - Stored in browser localStorage
  - Persistent across sessions

- Pagination:
  - Server-side pagination for large datasets

- Responsive UI:
  - Built with Bootstrap 5
  - Mobile-friendly navigation (collapsible navbar)

---

## Tech Stack

Frontend:

- HTML, CSS, JavaScript (Vanilla)
- Bootstrap 5
- Leaflet.js

Backend:

- Node.js
- Express

APIs:

- Met Museum API
- Harvard Art Museums API
- Wikipedia API

Deployment:

- Google Cloud Run (Docker)

---

## Project Structure

art-explorer/
  server.js
  package.json
  Dockerfile
  public/
    index.html
    css/
    js/

---

## Setup and Run Locally

1. Install dependencies:
   npm install

2. Set environment variable:
   export HARVARD_API_KEY=your_api_key

3. Start server:
   node server.js

4. Open in browser:
   <http://localhost:8080>

---

## Deployment (Google Cloud Run)

gcloud run deploy art-explorer \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars HARVARD_API_KEY=your_api_key

---

## Key Learnings

- Building full-stack applications with API aggregation
- Designing RESTful backend services
- Managing client-side state and persistence
- Implementing responsive UI with Bootstrap
- Deploying containerized applications using Cloud Run

---

## Author

Boyang Mu  
GitHub: <https://github.com/BoyangMu>
