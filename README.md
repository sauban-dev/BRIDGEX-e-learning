<<<<<<< HEAD
# BridgeX React + Vite Frontend

This folder contains the React conversion of the supplied BridgeX frontend archive.

## Pages converted

- `/` — Home
- `/about` — About
- `/courses` — Courses
- `/join` — Join
- `/login` — Login
- `/program` — Program
- `/talk` — Talk
- `/admin` — Admin dashboard
- `/instructor` — Instructor dashboard
- `/student` — Student dashboard

The supplied 3D HTML, CSS and JavaScript files were intentionally excluded.

## Run locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Dependencies

- React
- React DOM
- React Router DOM
- Vite
- @vitejs/plugin-react

## Conversion notes

- The supplied CSS has been kept as separate files under `src/styles` and is loaded per page so unrelated page styles do not cascade into each other.
- Existing page JavaScript is retained under `public/legacy` and loaded only by its corresponding React page. The login page's inline password-toggle and demo-submit code has been moved into a React lifecycle component; role tabs and role query parameters are wired as well.
- The source archive contained `couses.js` (misspelled); it is installed as `courses.js` in the React project.
- The source archive did not contain separate `join.js` or `login.js` files. Join form behavior beyond the native HTML form controls was therefore not available to migrate. No backend or database has been added.
- The source dashboard scripts use demo data and local DOM interactions as supplied. Authentication/API behavior remains dependent on the original external API, which was not included in the archive.
=======
# BRIDGEX-e-learning
>>>>>>> e9e927451ec1d210936301ecedbcf49e2e2213e9
