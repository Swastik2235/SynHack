# Troubleshooting Guide

Common issues and their solutions for the VNIT Hostel Grievance Management System.

## Table of Contents

1. [Docker Issues](#docker-issues)
2. [Database Issues](#database-issues)
3. [Redis Issues](#redis-issues)
4. [Backend Issues](#backend-issues)
5. [Frontend Issues](#frontend-issues)
6. [Network Issues](#network-issues)
7. [Build Issues](#build-issues)
8. [Performance Issues](#performance-issues)

---

## Docker Issues

### Error: "Cannot connect to Docker daemon"

**Symptoms:**
```
Cannot connect to the Docker daemon at unix:///var/run/docker.sock
```

**Solutions:**

**Windows:**
1. Start Docker Desktop from Start Menu
2. Wait for Docker to fully start (whale icon in system tray should be steady)
3. Verify: `docker ps`

**Linux:**
```bash
sudo systemctl start docker
sudo systemctl enable docker
```

**Mac:**
1. Start Docker Desktop from Applications
2. Wait for status bar icon to show "Docker Desktop is running"

---

### Error: "Port is already allocated"

**Symptoms:**
```
Error: bind: address already in use
```

**Solutions:**

**Windows:**
```powershell
# Find process using port 3000
netstat -ano | findstr :3000

# Kill process (replace PID)
taskkill /PID <PID> /F
```

**Linux/Mac:**
```bash
# Find process using port 3000
lsof -i :3000

# Kill process
kill -9 <PID>
```

**Alternative:** Change port in `.env` file:
```env
FRONTEND_PORT=3001
PORT=3002
```

---

### Error: "No space left on device"

**Symptoms:**
```
Error: no space left on device
```

**Solutions:**

```bash
# Remove unused containers
docker container prune -f

# Remove unused images
docker image prune -a -f

# Remove unused volumes
docker volume prune -f

# Remove everything unused
docker system prune -a --volumes -f
```

---

### Error: "Network not found"

**Symptoms:**
```
Error: network vnit-network not found
```

**Solutions:**

```bash
# Recreate network
docker network create vnit-network

# Or restart with docker-compose
docker-compose down
docker-compose up -d
```

---

## Database Issues

### Error: "Connection refused" to PostgreSQL

**Symptoms:**
```
Error: connect ECONNREFUSED 127.0.0.1:5432
```

**Solutions:**

1. **Check if PostgreSQL container is running:**
```bash
docker-compose ps postgres
```

2. **Check PostgreSQL logs:**
```bash
docker-compose logs postgres
```

3. **Restart PostgreSQL:**
```bash
docker-compose restart postgres
```

4. **Verify PostgreSQL is ready:**
```bash
docker-compose exec postgres pg_isready -U postgres
```

5. **Check environment variables:**
```bash
# In backend/.env
DB_HOST=postgres  # For Docker
DB_HOST=localhost # For local development
```

---

### Error: "Database does not exist"

**Symptoms:**
```
Error: database "vnit_hostel_grievance" does not exist
```

**Solutions:**

1. **Create database manually:**
```bash
docker-compose exec postgres psql -U postgres -c "CREATE DATABASE vnit_hostel_grievance;"
```

2. **Or restart with init script:**
```bash
docker-compose down -v
docker-compose up -d
```

---

### Error: "Migrations failed"

**Symptoms:**
```
Error: Migration failed
```

**Solutions:**

1. **Check migration status:**
```bash
docker-compose exec backend npx sequelize-cli db:migrate:status
```

2. **Undo last migration:**
```bash
docker-compose exec backend npx sequelize-cli db:migrate:undo
```

3. **Reset database (WARNING: deletes all data):**
```bash
docker-compose down -v
docker-compose up -d postgres
sleep 10
docker-compose exec backend npm run db:migrate
```

4. **Check migration files:**
- Ensure all migration files are in `backend/src/migrations/`
- Check for syntax errors in migration files

---

### Error: "Too many connections"

**Symptoms:**
```
Error: too many connections for role "postgres"
```

**Solutions:**

1. **Restart PostgreSQL:**
```bash
docker-compose restart postgres
```

2. **Check connection pool settings in backend:**
```typescript
// backend/src/config/database.ts
pool: {
  max: 20,  // Reduce if needed
  min: 5,
  acquire: 30000,
  idle: 10000
}
```

---

## Redis Issues

### Error: "Connection refused" to Redis

**Symptoms:**
```
Error: connect ECONNREFUSED 127.0.0.1:6379
```

**Solutions:**

1. **Check if Redis container is running:**
```bash
docker-compose ps redis
```

2. **Check Redis logs:**
```bash
docker-compose logs redis
```

3. **Restart Redis:**
```bash
docker-compose restart redis
```

4. **Test Redis connection:**
```bash
docker-compose exec redis redis-cli ping
# Expected: PONG
```

5. **Check environment variables:**
```bash
# In backend/.env
REDIS_HOST=redis  # For Docker
REDIS_HOST=localhost # For local development
```

---

### Error: "Redis out of memory"

**Symptoms:**
```
Error: OOM command not allowed when used memory > 'maxmemory'
```

**Solutions:**

1. **Clear Redis cache:**
```bash
docker-compose exec redis redis-cli FLUSHALL
```

2. **Increase Redis memory:**
```yaml
# docker-compose.yml
redis:
  command: redis-server --maxmemory 512mb --maxmemory-policy allkeys-lru
```

3. **Check memory usage:**
```bash
docker-compose exec redis redis-cli INFO memory
```

---

## Backend Issues

### Error: "Module not found"

**Symptoms:**
```
Error: Cannot find module '@/models/User'
```

**Solutions:**

1. **Rebuild shared package:**
```bash
npm run build:shared
```

2. **Reinstall dependencies:**
```bash
cd backend
rm -rf node_modules
npm install
```

3. **Check TypeScript paths:**
```json
// backend/tsconfig.json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

---

### Error: "JWT secret not configured"

**Symptoms:**
```
Error: JWT_SECRET is not defined
```

**Solutions:**

1. **Generate JWT secrets:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

2. **Add to backend/.env:**
```env
JWT_SECRET=your-generated-secret-here
JWT_REFRESH_SECRET=another-generated-secret-here
```

3. **Restart backend:**
```bash
docker-compose restart backend
```

---

### Error: "Port 3001 already in use"

**Symptoms:**
```
Error: listen EADDRINUSE: address already in use :::3001
```

**Solutions:**

1. **Find and kill process:**
```bash
# Windows
netstat -ano | findstr :3001
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :3001
kill -9 <PID>
```

2. **Change port in .env:**
```env
PORT=3002
```

---

### Error: "File upload failed"

**Symptoms:**
```
Error: ENOENT: no such file or directory, open '/app/backend/uploads/...'
```

**Solutions:**

1. **Create uploads directory:**
```bash
docker-compose exec backend mkdir -p uploads temp
```

2. **Check volume mounts:**
```bash
docker-compose ps backend
docker volume ls
```

3. **Check file permissions:**
```bash
docker-compose exec backend ls -la uploads
```

---

## Frontend Issues

### Error: "Failed to fetch"

**Symptoms:**
```
TypeError: Failed to fetch
```

**Solutions:**

1. **Check backend is running:**
```bash
curl http://localhost:3001/health
```

2. **Check CORS configuration:**
```typescript
// backend/src/server.ts
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
```

3. **Check API URL in frontend/.env:**
```env
VITE_API_BASE_URL=http://localhost:3001/api/v1
```

4. **Clear browser cache:**
- Press Ctrl+Shift+Delete
- Clear cached images and files

---

### Error: "WebSocket connection failed"

**Symptoms:**
```
WebSocket connection to 'ws://localhost:3001' failed
```

**Solutions:**

1. **Check Socket.IO URL:**
```env
# frontend/.env
VITE_SOCKET_URL=http://localhost:3001
```

2. **Check backend Socket.IO setup:**
```bash
docker-compose logs backend | grep -i socket
```

3. **Check CORS for WebSocket:**
```typescript
// backend/src/server.ts
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:3000',
    credentials: true
  }
});
```

---

### Error: "Blank page after build"

**Symptoms:**
- Frontend shows blank page
- Console shows 404 errors for assets

**Solutions:**

1. **Check build output:**
```bash
ls -la frontend/dist
```

2. **Rebuild frontend:**
```bash
npm run build:frontend
```

3. **Check nginx configuration:**
```bash
docker-compose exec frontend nginx -t
```

4. **Check browser console for errors**

---

## Network Issues

### Error: "Network timeout"

**Symptoms:**
```
Error: connect ETIMEDOUT
```

**Solutions:**

1. **Check Docker network:**
```bash
docker network ls
docker network inspect vnit-hostel-grievance-system_vnit-network
```

2. **Restart Docker network:**
```bash
docker-compose down
docker-compose up -d
```

3. **Check firewall settings:**
- Ensure Docker ports are not blocked
- Check antivirus software

---

### Error: "DNS resolution failed"

**Symptoms:**
```
Error: getaddrinfo ENOTFOUND postgres
```

**Solutions:**

1. **Use IP instead of hostname:**
```env
# For testing only
DB_HOST=172.17.0.2
```

2. **Restart Docker:**
```bash
docker-compose down
docker-compose up -d
```

3. **Check /etc/hosts (Linux/Mac):**
```bash
cat /etc/hosts
```

---

## Build Issues

### Error: "TypeScript compilation failed"

**Symptoms:**
```
Error: TS2307: Cannot find module
```

**Solutions:**

1. **Install dependencies:**
```bash
npm install
```

2. **Build in order:**
```bash
npm run build:shared
npm run build:backend
npm run build:frontend
```

3. **Check tsconfig.json:**
- Ensure paths are correct
- Check include/exclude patterns

4. **Clear TypeScript cache:**
```bash
rm -rf backend/dist
rm -rf frontend/dist
rm -rf shared/dist
npm run build
```

---

### Error: "Docker build failed"

**Symptoms:**
```
Error: failed to solve with frontend dockerfile.v0
```

**Solutions:**

1. **Check Dockerfile syntax:**
```bash
docker build -f backend/Dockerfile .
```

2. **Clear Docker build cache:**
```bash
docker builder prune -a
```

3. **Check .dockerignore:**
- Ensure node_modules is ignored
- Ensure .env files are not ignored

4. **Build with no cache:**
```bash
docker-compose build --no-cache
```

---

## Performance Issues

### Issue: "Slow response times"

**Solutions:**

1. **Check resource usage:**
```bash
docker stats
```

2. **Increase Docker resources:**
- Docker Desktop → Settings → Resources
- Increase CPU and Memory

3. **Check database indexes:**
```sql
-- Connect to database
docker-compose exec postgres psql -U postgres vnit_hostel_grievance

-- Check indexes
\di
```

4. **Enable Redis caching:**
- Verify Redis is running
- Check cache hit rates

5. **Check logs for slow queries:**
```bash
docker-compose logs backend | grep -i "slow"
```

---

### Issue: "High memory usage"

**Solutions:**

1. **Check memory usage:**
```bash
docker stats --no-stream
```

2. **Restart services:**
```bash
docker-compose restart
```

3. **Clear Redis cache:**
```bash
docker-compose exec redis redis-cli FLUSHALL
```

4. **Check for memory leaks:**
```bash
docker-compose logs backend | grep -i "memory"
```

---

## General Debugging Steps

### 1. Check All Services

```bash
docker-compose ps
```

All services should show "Up" status.

### 2. Check Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
docker-compose logs -f redis
```

### 3. Restart Services

```bash
# Restart specific service
docker-compose restart backend

# Restart all services
docker-compose restart

# Full restart
docker-compose down
docker-compose up -d
```

### 4. Clean Restart

```bash
# Stop and remove everything
docker-compose down -v

# Start fresh
docker-compose up -d

# Run migrations
docker-compose exec backend npm run db:migrate
docker-compose exec backend npm run db:seed
```

### 5. Check Environment Variables

```bash
# Backend
docker-compose exec backend env | grep -E "DB_|REDIS_|JWT_"

# Frontend
docker-compose exec frontend env | grep VITE_
```

### 6. Verify Connectivity

```bash
# Backend to Database
docker-compose exec backend nc -zv postgres 5432

# Backend to Redis
docker-compose exec backend nc -zv redis 6379

# Frontend to Backend
curl http://localhost:3001/health
```

---

## Still Having Issues?

1. **Check Documentation:**
   - [WINDOWS_SETUP.md](WINDOWS_SETUP.md)
   - [QUICKSTART.md](QUICKSTART.md)
   - [DEPLOYMENT.md](DEPLOYMENT.md)
   - [PREFLIGHT_CHECKLIST.md](PREFLIGHT_CHECKLIST.md)

2. **Enable Debug Logging:**
```env
# backend/.env
LOG_LEVEL=debug
NODE_ENV=development
```

3. **Check GitHub Issues:**
   - Search existing issues
   - Create new issue with logs

4. **Contact Support:**
   - Email: support@vnitgriefance.com
   - Include: logs, error messages, steps to reproduce

---

## Useful Commands Reference

```bash
# Docker
docker-compose ps                    # Check status
docker-compose logs -f               # View logs
docker-compose restart <service>     # Restart service
docker-compose down -v               # Clean restart
docker system prune -a --volumes -f  # Clean everything

# Database
docker-compose exec postgres psql -U postgres vnit_hostel_grievance
docker-compose exec backend npm run db:migrate
docker-compose exec backend npm run db:seed

# Redis
docker-compose exec redis redis-cli ping
docker-compose exec redis redis-cli FLUSHALL

# Health Checks
curl http://localhost:3001/health
curl http://localhost:3000/health

# Build
npm run build
docker-compose build --no-cache
```
