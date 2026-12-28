# Corda Hospital

A full-stack hospital website built around one idea: looking closer. On the home page a lens passes over a man's chest and shows what a doctor would see, and scrolling takes you inside a beating heart. The same lens opens every page, button and picture.

Built with Next.js 16 (App Router), React 19, Tailwind 4, three.js, Motion, Drizzle and SQLite (libSQL).

**Corda is fictional.** Replace the sample content listed below before using this for a real hospital.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

The first run creates the database in `data/` and a staff login. The email and password are written to `.env.local`. Sign in at `/account` and you land on `/staff`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Sets up the database, then starts the development server |
| `npm run build` and `npm start` | Production build and server |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm run test:e2e` | Browser tests against the production build, with their own database. Run `npm run build` first |
| `npm run db:generate` | Creates a migration after you edit `src/db/schema.ts` |

## Put it online

1. Create a hosted libSQL database (Turso, for example) and set `DATABASE_URL` and `DATABASE_AUTH_TOKEN`. A local SQLite file only works on a server with a permanent disk.
2. Set `NEXT_PUBLIC_SITE_URL` to your address, and `STAFF_EMAIL` and `STAFF_PASSWORD` to the first staff login.
3. Run `npm run db:setup` once against that database, then deploy.

Good to know:

- Sign-in cookies need HTTPS in production. To try a production build over plain HTTP on another device, set `ALLOW_HTTP_COOKIES=1`.
- The rate limiter lives in memory and trusts the last `x-forwarded-for` address, so run the site behind one proxy (Vercel, nginx). If you run several servers, move `src/lib/limit.ts` to a shared store.
- No email or SMS is sent. Bookings and messages appear on the staff desk. Add a provider in `src/app/actions/public.ts` if you want confirmations.

## Where to change things

| What | Where |
| --- | --- |
| Name, phone, address, hours | `src/lib/site.ts` |
| Departments, services, rooms | `src/lib/departments.ts` |
| Doctors, fees, clinic hours | `src/lib/doctors.ts` |
| Health checks, FAQs, articles, jobs, body finder | `src/lib/content.ts` |
| First-aid steps | `src/components/first-aid.tsx` |
| Colours, type and motion | `src/app/globals.css` |
| Who gets the still version, and the motion switch in the header | `src/lib/motion.ts` |
| Photos and film | `public/media`, prepared from `assets-src` by `node assets-src/tools/export.mjs` |
| 3D models and organ pictures | `blender/*.py` build `public/models/*.glb` and `public/media/organ` |

Before launch, have a clinician review the first-aid steps, the body finder and the articles, and have a lawyer review `/privacy` and `/terms`. The people, rooms and film are AI-generated: replace them with photographs of your own staff and building. The anatomy is rendered from [BodyParts3D](https://lifesciencedb.jp/bp3d/) (© The Database Center for Life Science, CC BY 4.0) and the [Human Reference Atlas](https://humanatlas.io/) (CC BY 4.0). Keep the credit in the footer.
