# Windows Setup Guide

This guide provides step-by-step instructions for setting up and running the VNIT Hostel Grievance System on Windows.

## Prerequisites

1. **Docker Desktop for Windows**
   - Download from: https://www.docker.com/products/docker-desktop
   - Ensure WSL 2 backend is enabled
   - Minimum 4GB RAM allocated to Docker

2. **Node.js 18+**
   - Download from: https://nodejs.org/
   - Verify installation: `node --version`

3. **Git for Windows**
   - Download from: https://git-scm.com/download/win

## Quick Start

### Option 1: Docker Deployment (Recommended)

1. **Clone the repository**
```powershell
git clone <repository-url>
cd vnit-hostel-grievance-system
```

2. **Copy environment files**
```powershell
# Backend
Copy-Item backend\.env.example backend\.env

# Frontend  
Copy-Item frontend\.env.example frontend\.env
```

3. **Start services with Docker**
```powershell
# Start all services
docker-compose up -d

# Wait for services to be ready (about 30 seconds)
Start-Sleep -Seconds 30

# Run database migrations
docker-compose exec backend npm run db:migrate

# Seed database with demo data
docker-compose exec backend npm run db:seed
```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Health Check: http://localhost:3001/health

### Option 2: Local Development

1. **Start database and Redis with Docker**
```powershell
npm run docker:dev
```

2. **Install dependencies**
```powershell
npm install
```

3. **Run database migrations**
```powershell
cd backend
npm run db:migrate
npm run db:seed
cd ..
```

4. **Start development servers**
```powershell
npm run dev
```

## Common Commands

### Docker Commands

```powershell
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Restart a service
docker-compose restart backend

# Check service status
docker-compose ps

# Execute command in container
docker-compose exec backend npm run db:migrate
```

### npm Commands

```powershell
# Start development
npm run dev

# Build all packages
npm run build

# Run linting
npm run lint

# Type checking
npm run type-check

# Start Docker services
npm run docker:up

# Stop Docker services
npm run docker:down

# Start dev database only
npm run docker:dev
```

## Troubleshooting

### Port Already in Use

**Problem:** Error: "port is already allocated"

**Solution:**
```powershell
# Find process using port 3000
netstat -ano | findstr :3000

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F

# Or change port in .env file
# FRONTEND_PORT=3001
```

### Docker Desktop Not Running

**Problem:** "Cannot connect to Docker daemon"

**Solution:**
1. Start Docker Desktop from Start Menu
2. Wait for Docker to fully start (whale icon in system tray)
3. Try command again

### WSL 2 Installation Required

**Problem:** "WSL 2 installation is incomplete"

**Solution:**
```powershell
# Run as Administrator
wsl --install
wsl --set-default-version 2

# Restart computer
# Start Docker Desktop again
```

### Database Connection Error

**Problem:** Backend can't connect to database

**Solution:**
```powershell
# Check if PostgreSQL container is running
docker-compose ps postgres

# Restart database
docker-compose restart postgres

# Check database logs
docker-compose logs postgres

# Verify database is ready
docker-compose exec postgres pg_isready -U postgres
```

### Redis Connection Error

**Problem:** Backend can't connect to Redis

**Solution:**
```powershell
# Check if Redis container is running
docker-compose ps redis

# Restart Redis
docker-compose restart redis

# Test Redis connection
docker-compose exec redis redis-cli ping
```

### Permission Denied on Scripts

**Problem:** Cannot execute .sh scripts

**Solution:**
Scripts are for Linux/Mac. On Windows, use the npm commands or Docker commands directly:

Instead of `./scripts/deploy.sh`, use:
```powershell
docker-compose up -d
docker-compose exec backend npm run db:migrate
```

### Node Modules Issues

**Problem:** Module not found errors

**Solution:**
```powershell
# Clean install
Remove-Item -Recurse -Force node_modules
Remove-Item -Recurse -Force frontend\node_modules
Remove-Item -Recurse -Force backend\node_modules
Remove-Item -Recurse -Force shared\node_modules

npm install
```

### Build Errors

**Problem:** TypeScript compilation errors

**Solution:**
```powershell
# Clean build
npm run build:shared
npm run build:backend
npm run build:frontend
```

## Verification Steps

### 1. Check Docker Services

```powershell
docker-compose ps
```

Expected output: All services should show "Up" status

### 2. Check Backend Health

```powershell
curl http://localhost:3001/health
```

Or open in browser: http://localhost:3001/health

Expected output:
```json
{
  "status": "OK",
  "timestamp": "2024-11-08T..."
}
```

### 3. Check Frontend

Open browser: http://localhost:3000

Expected: Login page should load

### 4. Check Database

```powershell
docker-compose exec postgres psql -U postgres -d vnit_hostel_grievance -c "\dt"
```

Expected: List of tables should appear

### 5. Check Redis

```powershell
docker-compose exec redis redis-cli ping
```

Expected output: `PONG`

## Default Login Credentials

After seeding the database:

**Admin:**
- Email: admin@vnit.ac.in
- Password: Admin@123

**Student:**
- Email: student@vnit.ac.in
- Password: Student@123

**Worker:**
- Email: worker@vnit.ac.in
- Password: Worker@123

## Development Workflow

### Making Changes

1. **Backend changes:**
   - Edit files in `backend/src/`
   - Changes auto-reload with `npm run dev`

2. **Frontend changes:**
   - Edit files in `frontend/src/`
   - Changes auto-reload with `npm run dev`

3. **Database changes:**
   - Create migration: `cd backend && npx sequelize-cli migration:generate --name your-migration-name`
   - Edit migration file in `backend/src/migrations/`
   - Run migration: `npm run db:migrate`

### Running Tests

```powershell
# Backend tests
cd backend
npm test

# Frontend tests
cd frontend
npm test
```

## Stopping Services

### Stop Docker Services

```powershell
# Stop services (keeps data)
docker-compose down

# Stop and remove all data
docker-compose down -v
```

### Stop Development Servers

Press `Ctrl+C` in the terminal running `npm run dev`

## Performance Tips

1. **Allocate more RAM to Docker**
   - Docker Desktop → Settings → Resources
   - Increase Memory to 4GB or more

2. **Enable WSL 2**
   - Much faster than Hyper-V backend
   - Better file system performance

3. **Exclude from Windows Defender**
   - Add project folder to exclusions
   - Speeds up file operations

4. **Use PowerShell 7**
   - Download from: https://github.com/PowerShell/PowerShell
   - Better performance than Windows PowerShell 5.1

## Next Steps

1. ✅ Services are running
2. 📝 Configure environment variables for your needs
3. 🔐 Change default passwords in production
4. 📊 Enable monitoring (see DEPLOYMENT.md)
5. 🚀 Deploy to production (see DEPLOYMENT.md)

## Getting Help

- **Documentation**: Check DEPLOYMENT.md and INFRASTRUCTURE.md
- **Issues**: https://github.com/your-org/vnit-hostel-grievance-system/issues
- **Email**: support@vnitgriefance.com

## Useful PowerShell Aliases

Add these to your PowerShell profile for convenience:

```powershell
# Open profile
notepad $PROFILE

# Add these aliases
function dc { docker-compose $args }
function dcup { docker-compose up -d }
function dcdown { docker-compose down }
function dclogs { docker-compose logs -f $args }
function dcps { docker-compose ps }
```

Then use:
```powershell
dc up -d          # Start services
dc down           # Stop services
dclogs backend    # View backend logs
dcps              # Check status
```
