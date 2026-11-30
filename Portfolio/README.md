# React + Vite

## Portfolio data API

Portfolio content is served from a self-hosted Node.js API and stored in SQLite on
the API host. The API must run on a host with persistent disk storage; do not place
the SQLite file on an ephemeral serverless filesystem.

### Local development

1. Use Node.js 22.13 or newer.
2. Copy `.env.example` to `.env` and set `ADMIN_PASSWORD` to a long, unique value.
3. Start the API with `npm run dev:api`.
4. In a second terminal, start the website with `npm run dev`.

The Vite development server proxies `/api` to `http://localhost:5181`. The database
is created at `server/data/portfolio.sqlite` by default and is excluded from git.
To copy the actual Supabase blog rows and Storage images, keep the existing
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local`, then run
`npm run migrate:supabase` once from the API host with `DATABASE_PATH` and
`MEDIA_PATH` set to the persistent VPS locations. This reads every blog row,
preserves its title, text, date, category, excerpt, and read-time fields, and copies
supported Supabase Storage image files into `server/data/media`. If you skip the
script, the first successful admin sign-in copies that browser's saved portfolio
data and migrates cached blog images instead.

### Deployment

Deploy the Vite frontend as usual and run `node server/index.js` on a persistent
Node.js 22.13+ VPS. Configure these server environment variables:

- `ADMIN_PASSWORD`: the admin passkey; never expose it as a `VITE_` variable.
- `DATABASE_PATH`: an absolute path on persistent storage, such as `/var/lib/portfolio/portfolio.sqlite`.
- `FRONTEND_ORIGIN`: the exact HTTPS origin of the deployed frontend.
- `PORT`: the API listening port if required by the host.
- `NODE_ENV=production`: enables secure cross-origin session cookies.

Set the frontend build variable `VITE_API_BASE_URL` to the API's HTTPS origin.
Use frontend and API domains under the same site (for example, `portfolio.example.com`
and `api.example.com`) so browsers accept the secure admin session cookie. Configure
TLS and a reverse proxy/firewall on the VPS, and back up the SQLite database file
regularly. Run the one-time blog migration against the production database before
switching traffic; subsequent clients read the shared database and locally stored
images. Keep the old Supabase URL and publishable key only for this migration, then
remove them from the API host.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
