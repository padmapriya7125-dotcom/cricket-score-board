# Real-Time Cricket Scoreboard

A simple website showing live, upcoming and completed cricket matches using CricAPI.

Live Website: PASTE_YOUR_PAGES_DEV_LINK
Video Presentation: PASTE_VIDEO_LINK

## Team Details
| Name | Registration No. | Contribution |
|---|---|---|
| MEMBER 1 | REG NO | CONTRIBUTION |
| MEMBER 2 | REG NO | CONTRIBUTION |

Team Name: YOUR TEAM NAME | Course Code: YOUR COURSE CODE

## Problem Statement
Users need a centralized and easy-to-use solution for real-time sports scoreboards, because existing manual processes can make information difficult to organize, update and access.

## Objective
Develop a functional real-time cricket scoreboard that demonstrates structured data management, user interaction and a clear workflow for the target users.

## Features
- Live / upcoming / completed matches visible without login
- Search and status filter
- Dashboard with match counts
- Register / login with validation, plus one-click demo login (admin@demo.com / admin123, user@demo.com / user123)
- Profile management
- Watchlist with notes (add, edit, delete)
- Admin panel (demo admin): add and delete manual matches
- Responsive layout

## Technologies
HTML, CSS, JavaScript, CricAPI, Cloudflare Pages Functions, GitHub, localStorage

## Folder Structure
```
index.html        page structure
style.css         styling
script.js         site logic
functions/api.js  Cloudflare function that calls the API using the hidden key
```

## Deploy
1. Push this folder to a GitHub repository.
2. Cloudflare > Workers & Pages > Create > Pages > Connect to Git > select the repo > Save and Deploy (leave build command and output directory empty).
3. Project > Settings > Variables and Secrets > add `CRICKET_API_KEY` = your CricAPI key.
4. Deployments > Retry deployment (or push any small change) so the variable takes effect.

The API key is stored only in Cloudflare and is never in this repository.

## Limitations
Accounts are stored in browser localStorage, so they are not shared between devices.
