# Database Setup Guide — AthletiQ

## Option 1: Supabase PostgreSQL (Recommended for production)

1. Create a new Supabase project at https://supabase.com/dashboard.
2. Copy the **Connection Pooling** or **Direct Connection** URI from `Project Settings -> Database`.
3. Put it into `backend/.env`:
   ```env
   DATABASE_URL="postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres?sslmode=require"
   ```
4. Apply the schema either using Prisma or raw SQL:
   ```bash
   cd backend
   npx prisma generate
   npx prisma migrate deploy
   # Or run database/schema.sql in Supabase SQL Editor
   npm run db:seed
   ```

## Option 2: Local PostgreSQL via Docker Compose

From the repository root:
```bash
docker compose up -d postgres
cd backend
cp .env.example .env
npx prisma generate
npx prisma db push
npm run db:seed
```

## Option 3: Local PostgreSQL Installation

1. Install PostgreSQL 15+ and create a database:
   ```sql
   CREATE DATABASE athletiq_db;
   ```
2. Update `DATABASE_URL` in `backend/.env`.
3. Execute `database/schema.sql` using `psql -U postgres -d athletiq_db -f database/schema.sql` or run `npx prisma migrate deploy`.
4. Seed realistic sample data with `npm run db:seed`.
