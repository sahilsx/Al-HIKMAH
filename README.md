# Al-Hikmah Darasgah

The academy dashboard manages classes, students, attendance, fees, books, notices and tasks. The scholar directory, timetable and overview are calculated from saved records. Guest workspaces start with editable fictional demo records. A new staff database starts empty. Add a class first, then enroll students.

## Run locally

Use Node 22.13 or later, install the dependencies with `npm ci`, then run `npm start`. Open http://127.0.0.1:4173. The local backend uses SQLite in `.academy-data/academy.sqlite`. Set `PORT` or `ACADEMY_DATA_DIR` to change the port or database directory.

## Hosted storage

The private Sites deployment runs the same API with a persistent D1 database. The hosting manifest declares the DB binding and the drizzle directory contains its schema migration. Local development and the hosted website use separate databases.

The previous version stored records in the browser. Opening the updated website in that same browser and origin imports locally entered records. Unchanged examples are skipped, except for classes needed by an enrolled student. Import retries use stable identifiers. Conflicts preserve the original browser copy.

## Vercel with MongoDB Atlas Free

Choose an Atlas **Free (M0)** cluster. Give the app database user read/write access to the `darasgah` database and configure Atlas network access for the host running the API. Set these server-side environment variables in the Vercel project before deploying this repository:

- `MONGODB_URI` — the Atlas driver connection string with the database user's URL-encoded credentials.
- `ACADEMY_ADMIN_PASSWORD` — a strong, unique staff password. Staff sign in through the website with username `admin` over HTTPS. Guest access works independently of this password.
- `MONGODB_DB` — optional database name, defaults to `darasgah`.

Vercel serves the React build and runs `api/academy.mjs` as a Node function. Staff records use the existing `academy_records` collection. Guest records use `guest_records` and are scoped to a random private key retained in the guest’s browser. Clearing site data removes access to that guest workspace. For local Atlas development, set `MONGODB_URI` in the ignored `.env.local` and run `npm start`. The local server binds to loopback.

### Migrate existing records

Pause edits during cutover. From the existing site, save the signed-in response from `/api/academy` as a private JSON file outside this repository. With the target Atlas credentials in `.env.local`, run:

```sh
node --env-file=.env.local scripts/import-atlas.mjs /path/to/academy-export.json
```

The importer preserves identifiers, attendance links and revisions. It verifies each destination record and stops on conflicts. Identical records can be imported again. Keep the original site available until the verified record count matches and you have tested the Vercel deployment.
