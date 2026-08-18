# Moon Rathi Portfolio — Production Full Stack

This package keeps the existing terminal/desktop portfolio UI while replacing the starter persistence layer with a real PostgreSQL-backed application and production-oriented admin CMS.

## Included

- Existing public portfolio design and interactions preserved.
- PostgreSQL-backed site content, projects, certificates, resume metadata, contact messages, admin sessions and audit logs.
- Secure password hashing with Node's `scrypt` and database-backed expiring sessions.
- Rate limiting for login/contact endpoints.
- Real resume PDF upload from the website, stored in PostgreSQL.
- Real certificate PDF/image uploads from the website, stored in PostgreSQL.
- Admin Console available from Sudo Admin Mode.
- Project and certificate CRUD without editing source code.
- Contact message inbox and audit log.
- Dockerfile + Docker Compose with health checks.
- Database schema is safe to run against the original starter schema and upgrades it with `ALTER TABLE ... IF NOT EXISTS`.

## Local development

1. Copy `.env.example` to `.env` and set a strong `ADMIN_PASSWORD`.
2. Start PostgreSQL:

```bash
docker compose up -d postgres
```

3. Install dependencies:

```bash
npm ci
```

4. Initialize/upgrade the database:

```bash
npm run db:init
```

5. Start the application:

```bash
npm run dev
```

Open `http://localhost:4173`.

## Zero-downtime deployment path

The cleanest always-on setup is:

- app host: [Render](https://render.com/)
- database: [Neon Postgres](https://neon.com/)
- edge/CDN: [Cloudflare](https://www.cloudflare.com/)

This repository is now stateless on the app side. Resume and certificate files are stored in PostgreSQL, so the app does not need a persistent container volume. That makes rolling deploys much simpler.

For a Render web service:

1. Set the service start command to `npm start`.
2. Set `DATABASE_URL` to your Neon connection string.
3. Set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `DATABASE_SSL=true`.
4. Point your domain at Render or place Cloudflare in front for faster global caching of static assets.
5. Keep the service on the default rolling deploy flow so old and new instances overlap during release.

## Full Docker deployment

Create `.env` with a strong `ADMIN_PASSWORD` and a strong `POSTGRES_PASSWORD`, then:

```bash
docker compose up -d --build
```

The app runs on port `4173` by default.

## Production checklist

- Put the application behind HTTPS/reverse proxy or a managed TLS load balancer.
- Use a managed PostgreSQL database for serious production workloads.
- Use strong, unique secrets and do not commit `.env`.
- Back up PostgreSQL regularly.
- Set `DATABASE_SSL=true` when using a TLS-enabled managed database.
- Restrict the database port from the public internet.
- Put a CDN/WAF/rate limiter in front of the application if exposed publicly.
- Configure a real email provider if outbound email notifications are desired; the database inbox is already included.
