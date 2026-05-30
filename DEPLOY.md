# Folivo — Deployment

## Local dev (Docker)

```bash
cp .env.example .env           # fill in RESEND_API_KEY and SESSION_SECRET
docker compose up -d postgres  # start Postgres only
npm install
npm run db:push                # push schema to local Postgres
npm run dev                    # Next.js dev server on :3000
```

## Local dev (full Docker)

```bash
docker compose up --build
```

## Database migrations

```bash
npm run db:generate   # generate migration files after schema changes
npm run db:migrate    # apply migrations
npm run db:studio     # open Drizzle Studio GUI
```

## Fly.io deployment

### First time

```bash
fly auth login
fly apps create folivo-studio
fly postgres create --name folivo-db --region lhr
fly postgres attach folivo-db --app folivo-studio

fly secrets set \
  SESSION_SECRET="$(openssl rand -base64 32)" \
  RESEND_API_KEY="re_xxxxxxxxxxxx" \
  EMAIL_FROM="Folivo <noreply@folivo.studio>"

fly deploy
```

### Subsequent deploys

```bash
fly deploy
```

### Run migrations in production

```bash
fly ssh console --app folivo-studio -C "npx drizzle-kit migrate"
```

### View logs

```bash
fly logs --app folivo-studio
```
