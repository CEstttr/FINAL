# Prototype Plan

This document summarizes the static prototype created for CYAN's magician world and the scope it covers.

Purpose
- Provide a browsable, clickable prototype that demonstrates key MVP flows: Tarot draw, community posting, item listings, and diviner booking UI.

Included pages
- `tarot.html` — client-only tarot draw (3-card draw). Uses `script.js` for shuffle.
- `community.html` — static post composer and sample posts.
- `market.html` — product listing mockups using images from `public/images`.
- `diviners.html` — sample diviner profiles and booking buttons.

Next steps
- Hook these pages to a backend API: auth, posts, items, bookings.
- Replace placeholder card names with full Tarot meanings and reversals.
- Implement sandbox payments and ID verification flow.
- Add accessibility improvements and responsive polish.

How to run
- Open the pages directly in a browser or serve the folder using a lightweight static server (for example, `npx http-server` or Python's `http.server`).

