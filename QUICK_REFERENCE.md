# Quick Reference Card

Essential commands and information for the VNIT Hostel Grievance System.

---

## 🚀 Quick Start

```bash
# 1. Copy environment files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. Start everything
docker-compose up -d

# 3. Setup database
docker-compose exec backend npm run db:migrate
docker-compose exec backend npm run db:seed

# 4. Access
# Frontend: http://localhost:3000
# Backend:  http://localhost:3001
```

---

## 📦 Docker Commands

### Start/Stop
```bash
docker-compose up -d              # Start all services
docker-compose down               # Stop all services
docker-compose down -v            # Stop and remove volumes
docker-compose restart            # Restart all services
docker-compose restart backend    # Restart specific service
```

### Logs
```bash
docker-compose logs -f            # All logs (follow)
docker-compose logs backend       # Backend logs
docker-compose logs frontend      # Frontend logs
docker-compose logs postgres      # Database logs
docker-compose logs redis         # Redis logs
```

### Status
```bash
docker-compose ps                 # Service status
docker stats                      # Resource usage
docker-compose exec backend env   # Check environment
```

---

## 🗄️ Database Commands

### Migrations
```bash
# Run migrations
docker-compose exec backend npm run db:migrate

# Check migration status
docker-compose exec backend npx sequelize-cli db:migrate:status

# Undo last migration
docker-compose exec backend npx sequelize-cli db:migrate:undo

# Create new migration
docker-compose exec backend npx sequelize-cli migration:generate --name your-migration-name
```

### Seeding
```bash
# Seed database
docker-compose exec backend npm run db:seed

# Undo all seeds
docker-compose exec backend npx sequelize-cli db:seed:undo:all
```

### Direct Access
```bash
# PostgreSQL CLI
docker-compose exec postgres psql -U postgres vnit_hostel_grievance

# Common SQL commands
\dt                               # List tables
\d users                          # Describe table
SELECT * FROM users LIMIT 5;      # Query data
\q                                # Quit
```

---

## 🔴 Redis Commands

```bash
# Redis CLI
docker-compose exec redis redis-cli

# Common Redis commands
PING                              # Test connection
KEYS *                            # List all keys
GET key_name                      # Get value
FLUSHALL                          # Clear all data
INFO                              # Server info
QUIT                              # Exit
```

---

## 🏥 Health Checks

```bash
# Backend health
curl http://localhost:3001/health

# Frontend health
curl http://localhost:3000/health

# Database health
docker-compose exec postgres pg_isready -U postgres

# Redis health
docker-compose exec redis redis-cli ping
```

---

## 🔧 Development Commands

### npm Scripts
```bash
npm run dev                       # Start dev servers
npm run build                     # Build all packages
npm run lint                      # Run linters
npm run type-check                # Type checking
npm run format                    # Format code
```

### Individual Services
```bash
npm run dev:backend               # Backend only
npm run dev:frontend              # Frontend only
npm run build:backend             # Build backend
npm run build:frontend            # Build frontend
npm run build:shared              # Build shared
```

---

## 🐛 Troubleshooting

### Quick Fixes
```bash
# Restart everything
docker-compose restart

# Clean restart
docker-compose down -v
docker-compose up -d

# Clear Docker cache
docker system prune -a --volumes -f

# Rebuild images
docker-compose build --no-cache

# Check logs for errors
docker-compose logs | grep -i error
```

### Port Issues (Windows)
```powershell
# Find process using port
netstat -ano | findstr :3000

# Kill process
taskkill /PID <PID> /F
```

### Port Issues (Linux/Mac)
```bash
# Find process using port
lsof -i :3000

# Kill process
kill -9 <PID>
```

---

## 📊 Monitoring

### Start Monitoring
```bash
docker-compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d
```

### Access Dashboards
- **Grafana:** http://localhost:3002 (admin/admin)
- **Prometheus:** http://localhost:9090

### Stop Monitoring
```bash
docker-compose -f docker-compose.monitoring.yml down
```

---

## 💾 Backup & Restore

### Backup (Linux/Mac)
```bash
./scripts/backup.sh               # Create backup
./scripts/backup.sh my-backup     # Named backup
```

### Restore (Linux/Mac)
```bash
./scripts/restore.sh backup-name  # Restore backup
```

### Manual Backup (All Platforms)
```bash
# Database
docker-compose exec postgres pg_dump -U postgres vnit_hostel_grievance > backup.sql

# Redis
docker-compose exec redis redis-cli SAVE
docker cp vnit-redis:/data/dump.rdb ./redis-backup.rdb

# Files
docker cp vnit-backend:/app/backend/uploads ./uploads-backup
```

---

## 🔐 Default Credentials

After seeding database:

| Role    | Email                  | Password    |
|---------|------------------------|-------------|
| Admin   | admin@vnit.ac.in       | Admin@123   |
| Student | student@vnit.ac.in     | Student@123 |
| Worker  | worker@vnit.ac.in      | Worker@123  |

**⚠️ Change these in production!**

---

## 🌐 URLs

### Development
- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:3001/api/v1
- **Health Check:** http://localhost:3001/health
- **WebSocket:** ws://localhost:3001

### Monitoring
- **Grafana:** http://localhost:3002
- **Prometheus:** http://localhost:9090

---

## 📁 Important Files

### Configuration
- `backend/.env` - Backend environment variables
- `frontend/.env` - Frontend environment variables
- `docker-compose.yml` - Main Docker configuration
- `.dockerignore` - Docker build exclusions

### Documentation
- `QUICKSTART.md` - Quick start guide
- `WINDOWS_SETUP.md` - Windows setup
- `DEPLOYMENT.md` - Full deployment guide
- `TROUBLESHOOTING.md` - Common issues
- `PREFLIGHT_CHECKLIST.md` - Pre-deployment checks

---

## 🔑 Environment Variables

### Backend (.env)
```env
NODE_ENV=development
PORT=3001
DB_HOST=postgres
DB_PORT=5432
DB_NAME=vnit_hostel_grievance
DB_USER=postgres
DB_PASSWORD=password
REDIS_HOST=redis
REDIS_PORT=6379
JWT_SECRET=your-secret-here
JWT_REFRESH_SECRET=your-refresh-secret-here
```

### Frontend (.env)
```env
VITE_API_BASE_URL=http://localhost:3001/api/v1
VITE_SOCKET_URL=http://localhost:3001
VITE_APP_NAME=VNIT Hostel Grievance System
```

---

## 🛠️ Make Commands (Linux/Mac)

```bash
make help                         # Show all commands
make start                        # Start services
make stop                         # Stop services
make logs                         # View logs
make db-migrate                   # Run migrations
make backup                       # Create backup
make health                       # Health check
make clean                        # Clean everything
```

---

## 📞 Getting Help

1. **Check Documentation:**
   - QUICKSTART.md
   - TROUBLESHOOTING.md
   - DEPLOYMENT.md

2. **Check Logs:**
   ```bash
   docker-compose logs -f
   ```

3. **Verify Services:**
   ```bash
   docker-compose ps
   ```

4. **Run Health Checks:**
   ```bash
   curl http://localhost:3001/health
   ```

5. **Contact Support:**
   - GitHub Issues
   - Email: support@vnitgriefance.com

---

## ⚡ Performance Tips

1. **Allocate more RAM to Docker** (4GB minimum)
2. **Enable WSL 2** (Windows)
3. **Use SSD** for Docker volumes
4. **Close unnecessary applications**
5. **Clear Docker cache** periodically

---

## 🔒 Security Checklist

- [ ] Change default passwords
- [ ] Generate strong JWT secrets
- [ ] Update admin credentials
- [ ] Configure CORS properly
- [ ] Enable SSL/TLS (production)
- [ ] Set secure cookie settings
- [ ] Configure rate limiting
- [ ] Review security headers

---

## 📝 Common Tasks

### Add New User
```bash
docker-compose exec postgres psql -U postgres vnit_hostel_grievance
INSERT INTO users (email, password, role) VALUES ('user@vnit.ac.in', 'hashed_password', 'resident');
```

### Clear Cache
```bash
docker-compose exec redis redis-cli FLUSHALL
```

### View Active Connections
```bash
docker-compose exec postgres psql -U postgres -c "SELECT * FROM pg_stat_activity;"
```

### Check Disk Usage
```bash
docker system df
```

### Export Database
```bash
docker-compose exec postgres pg_dump -U postgres vnit_hostel_grievance > backup_$(date +%Y%m%d).sql
```

---

## 🎯 Quick Deployment

### Development
```bash
docker-compose -f docker-compose.dev.yml up -d
npm run dev
```

### Staging
```bash
docker-compose up -d
```

### Production
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

---

**Last Updated:** November 8, 2024  
**Version:** 1.0.0
