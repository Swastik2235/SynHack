# Database Setup Guide

## Quick Setup Steps

### Step 1: Make sure PostgreSQL is running

Check if PostgreSQL is installed and running on your system.

### Step 2: Create the Database

Open a new terminal and run:

```bash
# Connect to PostgreSQL (you may need to adjust the username)
psql -U postgres

# In the PostgreSQL prompt, run:
CREATE DATABASE vnit_hostel_grievance;

# Exit PostgreSQL
\q
```

**OR** if you have `createdb` command:

```bash
createdb -U postgres vnit_hostel_grievance
```

### Step 3: Run Migrations and Seeders

```bash
cd backend
npm run db:migrate
npm run db:seed
```

### Step 4: Start the Backend

```bash
npm run dev
```

---

## If PostgreSQL is Not Installed

### Option 1: Install PostgreSQL

Download from: https://www.postgresql.org/download/windows/

During installation:
- Set password for postgres user (remember this!)
- Use default port: 5432

### Option 2: Use SQLite Instead (Quick Demo Solution)

If you don't have PostgreSQL and need to demo quickly, we can switch to SQLite.

Let me know if you need help with this!

---

## Verify Database Connection

After starting the backend, you should see:
```
✅ Database connection established successfully
```

If you see an error, check:
1. PostgreSQL is running
2. Database exists
3. Username/password in `.env` are correct
