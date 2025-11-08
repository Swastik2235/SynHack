# Pre-Flight Checklist

Use this checklist before running the application to ensure everything is configured correctly.

## ✅ Prerequisites Check

### Required Software

- [ ] Docker Desktop installed and running
  - Version: 20.10 or higher
  - WSL 2 enabled (Windows)
  - At least 4GB RAM allocated

- [ ] Node.js installed (for local development)
  - Version: 18.0.0 or higher
  - Check: `node --version`

- [ ] npm installed
  - Version: 8.0.0 or higher
  - Check: `npm --version`

- [ ] Git installed
  - Check: `git --version`

## ✅ Environment Configuration

### Backend Environment (.env)

- [ ] `backend/.env` file exists
  - Copy from: `backend/.env.example`

- [ ] Database configuration set:
  - [ ] `DB_NAME` (default: vnit_hostel_grievance)
  - [ ] `DB_USER` (default: postgres)
  - [ ] `DB_PASSWORD` (default: password)
  - [ ] `DB_HOST` (default: postgres for Docker, localhost for local)
  - [ ] `DB_PORT` (default: 5432)

- [ ] Redis configuration set:
  - [ ] `REDIS_HOST` (default: redis for Docker, localhost for local)
  - [ ] `REDIS_PORT` (default: 6379)

- [ ] JWT secrets configured:
  - [ ] `JWT_SECRET` (generate with: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`)
  - [ ] `JWT_REFRESH_SECRET` (generate separately)

- [ ] Port configuration:
  - [ ] `PORT` (default: 3001)

### Frontend Environment (.env)

- [ ] `frontend/.env` file exists
  - Copy from: `frontend/.env.example`

- [ ] API configuration set:
  - [ ] `VITE_API_BASE_URL` (default: http://localhost:3001/api/v1)
  - [ ] `VITE_SOCKET_URL` (default: http://localhost:3001)

## ✅ File Structure Verification

### Required Files

- [ ] `docker-compose.yml` exists
- [ ] `backend/Dockerfile` exists
- [ ] `frontend/Dockerfile` exists
- [ ] `frontend/nginx.conf` exists
- [ ] `.dockerignore` exists

### Backend Structure

- [ ] `backend/src/server.ts` exists
- [ ] `backend/src/models/` directory exists
- [ ] `backend/src/migrations/` directory exists
- [ ] `backend/src/seeders/` directory exists
- [ ] `backend/.sequelizerc` exists

### Frontend Structure

- [ ] `frontend/src/main.tsx` exists
- [ ] `frontend/src/App.tsx` exists
- [ ] `frontend/index.html` exists

## ✅ Docker Configuration

### Docker Compose Services

- [ ] PostgreSQL service configured
- [ ] Redis service configured
- [ ] Backend service configured
- [ ] Frontend service configured

### Networks

- [ ] `vnit-network` defined in docker-compose.yml

### Volumes

- [ ] `postgres_data` volume defined
- [ ] `redis_data` volume defined
- [ ] `backend_uploads` volume defined
- [ ] `backend_logs` volume defined

## ✅ Port Availability

Check that these ports are not in use:

- [ ] Port 3000 (Frontend)
  - Windows: `netstat -ano | findstr :3000`
  - Linux/Mac: `lsof -i :3000`

- [ ] Port 3001 (Backend)
  - Windows: `netstat -ano | findstr :3001`
  - Linux/Mac: `lsof -i :3001`

- [ ] Port 5432 (PostgreSQL)
  - Windows: `netstat -ano | findstr :5432`
  - Linux/Mac: `lsof -i :5432`

- [ ] Port 6379 (Redis)
  - Windows: `netstat -ano | findstr :6379`
  - Linux/Mac: `lsof -i :6379`

## ✅ Dependencies Installation

### Root Dependencies

- [ ] Run `npm install` in root directory
- [ ] No errors during installation

### Workspace Dependencies

- [ ] Backend dependencies installed
  - Check: `backend/node_modules` exists

- [ ] Frontend dependencies installed
  - Check: `frontend/node_modules` exists

- [ ] Shared dependencies installed
  - Check: `shared/node_modules` exists

## ✅ Build Verification

### Shared Package

- [ ] Run `npm run build:shared`
- [ ] No TypeScript errors
- [ ] `shared/dist` directory created

### Backend Build (Optional for Docker)

- [ ] Run `npm run build:backend`
- [ ] No TypeScript errors
- [ ] `backend/dist` directory created

### Frontend Build (Optional for Docker)

- [ ] Run `npm run build:frontend`
- [ ] No build errors
- [ ] `frontend/dist` directory created

## ✅ Docker Services

### Start Services

- [ ] Run `docker-compose up -d`
- [ ] All services start without errors
- [ ] Check status: `docker-compose ps`

### Service Health

- [ ] PostgreSQL is healthy
  - Check: `docker-compose exec postgres pg_isready -U postgres`
  - Expected: "accepting connections"

- [ ] Redis is healthy
  - Check: `docker-compose exec redis redis-cli ping`
  - Expected: "PONG"

- [ ] Backend is healthy
  - Check: `curl http://localhost:3001/health`
  - Expected: `{"status":"OK",...}`

- [ ] Frontend is accessible
  - Check: Open http://localhost:3000 in browser
  - Expected: Login page loads

## ✅ Database Setup

### Migrations

- [ ] Run migrations: `docker-compose exec backend npm run db:migrate`
- [ ] No migration errors
- [ ] All migrations executed successfully

### Seeding (Optional)

- [ ] Run seeders: `docker-compose exec backend npm run db:seed`
- [ ] Demo data created successfully

### Verification

- [ ] Check tables exist:
  ```bash
  docker-compose exec postgres psql -U postgres -d vnit_hostel_grievance -c "\dt"
  ```
- [ ] Expected tables: users, complaints, notifications, activity_logs, etc.

## ✅ Application Testing

### Backend API

- [ ] Health endpoint works: http://localhost:3001/health
- [ ] API base URL works: http://localhost:3001/api/v1
- [ ] CORS configured correctly

### Frontend

- [ ] Application loads: http://localhost:3000
- [ ] No console errors in browser
- [ ] Login page displays correctly
- [ ] Can navigate between pages

### Authentication

- [ ] Can login with demo credentials:
  - Admin: admin@vnit.ac.in / Admin@123
  - Student: student@vnit.ac.in / Student@123
  - Worker: worker@vnit.ac.in / Worker@123

### WebSocket Connection

- [ ] WebSocket connects successfully
- [ ] Check browser console for connection messages
- [ ] No WebSocket errors

## ✅ Logs Verification

### Backend Logs

- [ ] View logs: `docker-compose logs backend`
- [ ] No critical errors
- [ ] Server started successfully
- [ ] Database connected
- [ ] Redis connected

### Frontend Logs

- [ ] View logs: `docker-compose logs frontend`
- [ ] Nginx started successfully
- [ ] No configuration errors

### Database Logs

- [ ] View logs: `docker-compose logs postgres`
- [ ] Database initialized
- [ ] No connection errors

### Redis Logs

- [ ] View logs: `docker-compose logs redis`
- [ ] Redis started successfully
- [ ] AOF enabled

## ✅ Security Checks

### Production Readiness

- [ ] Change default database password
- [ ] Generate strong JWT secrets
- [ ] Update admin credentials after first login
- [ ] Configure CORS for production domain
- [ ] Enable SSL/TLS for production
- [ ] Set secure cookie settings
- [ ] Configure rate limiting

### Environment Variables

- [ ] No sensitive data in version control
- [ ] `.env` files in `.gitignore`
- [ ] Separate configs for dev/staging/prod

## ✅ Performance Checks

### Resource Usage

- [ ] Check Docker resource usage: `docker stats`
- [ ] CPU usage reasonable (< 50% idle)
- [ ] Memory usage reasonable (< 80%)
- [ ] No memory leaks

### Response Times

- [ ] Backend health check < 100ms
- [ ] Frontend loads < 2 seconds
- [ ] API responses < 500ms

## ✅ Monitoring (Optional)

### Monitoring Stack

- [ ] Start monitoring: `docker-compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d`
- [ ] Prometheus accessible: http://localhost:9090
- [ ] Grafana accessible: http://localhost:3002
- [ ] Metrics being collected

## 🚀 Ready to Launch

If all items are checked, you're ready to use the application!

### Quick Start Commands

**Start everything:**
```bash
docker-compose up -d
docker-compose exec backend npm run db:migrate
docker-compose exec backend npm run db:seed
```

**Access application:**
- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- Login with: admin@vnit.ac.in / Admin@123

**View logs:**
```bash
docker-compose logs -f
```

**Stop everything:**
```bash
docker-compose down
```

## 🐛 Troubleshooting

If any checks fail, refer to:
- [WINDOWS_SETUP.md](WINDOWS_SETUP.md) - Windows-specific setup
- [QUICKSTART.md](QUICKSTART.md) - Quick start guide
- [DEPLOYMENT.md](DEPLOYMENT.md) - Comprehensive deployment guide
- [INFRASTRUCTURE.md](INFRASTRUCTURE.md) - Infrastructure details

## 📝 Notes

- First startup may take 2-3 minutes for Docker to pull images
- Database migrations must run before the application works
- Seeding is optional but provides demo data for testing
- Health checks may fail for 30-60 seconds after startup (normal)
- Check logs if any service fails to start

## ✅ Verification Complete

Date: _______________
Verified by: _______________
Environment: [ ] Development [ ] Staging [ ] Production
Status: [ ] All checks passed [ ] Issues found (see notes)

Notes:
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________
