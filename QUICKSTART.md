# Quick Start Guide

Get the VNIT Hostel Grievance System up and running in minutes!

## Prerequisites

- Docker and Docker Compose installed
- Git installed
- 4GB RAM minimum
- 10GB free disk space

## 1. Clone and Setup

```bash
# Clone the repository
git clone https://github.com/your-org/vnit-hostel-grievance-system.git
cd vnit-hostel-grievance-system

# Copy environment files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

## 2. Start with Docker (Recommended)

### Option A: Using Make (Linux/Mac)

```bash
# Deploy to development
make deploy-dev

# Or manually
make start
make db-migrate
make db-seed
```

### Option B: Using Scripts (All Platforms)

```bash
# Make scripts executable (Linux/Mac)
chmod +x scripts/*.sh

# Deploy
./scripts/deploy.sh dev
```

### Option C: Using Docker Compose Directly

```bash
# Start services
docker-compose up -d

# Run migrations
docker-compose exec backend npm run db:migrate

# Seed database (optional)
docker-compose exec backend npm run db:seed
```

## 3. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **API Health**: http://localhost:3001/health

## 4. Default Login Credentials

After seeding the database:

**Admin:**
- Email: admin@vnit.ac.in
- Password: Admin@123

**Resident:**
- Email: student@vnit.ac.in
- Password: Student@123

**Worker:**
- Email: worker@vnit.ac.in
- Password: Worker@123

## 5. Verify Installation

```bash
# Check service status
docker-compose ps

# View logs
docker-compose logs -f

# Run health check
curl http://localhost:3001/health
```

## 6. Stop Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (clean slate)
docker-compose down -v
```

## Local Development (Without Docker)

### Prerequisites

- Node.js 18+
- PostgreSQL 15+
- Redis 7+

### Setup

```bash
# Install dependencies
npm install

# Start database and Redis with Docker
docker-compose -f docker-compose.dev.yml up -d

# Run migrations
cd backend
npm run db:migrate
npm run db:seed

# Start development servers
cd ..
npm run dev
```

## Troubleshooting

### Port Already in Use

```bash
# Check what's using the port
# Linux/Mac
lsof -i :3000
lsof -i :3001

# Windows
netstat -ano | findstr :3000
netstat -ano | findstr :3001

# Change ports in .env files
```

### Database Connection Error

```bash
# Restart database
docker-compose restart postgres

# Check database logs
docker-compose logs postgres

# Verify database is ready
docker-compose exec postgres pg_isready -U postgres
```

### Redis Connection Error

```bash
# Restart Redis
docker-compose restart redis

# Check Redis logs
docker-compose logs redis

# Test Redis connection
docker-compose exec redis redis-cli ping
```

### Permission Denied (Linux/Mac)

```bash
# Make scripts executable
chmod +x scripts/*.sh

# Fix Docker permissions
sudo usermod -aG docker $USER
newgrp docker
```

## Next Steps

1. **Read the Documentation**
   - [Deployment Guide](DEPLOYMENT.md)
   - [Infrastructure Documentation](INFRASTRUCTURE.md)

2. **Configure for Production**
   - Update environment variables
   - Generate SSL certificates
   - Setup monitoring

3. **Customize**
   - Update branding
   - Configure email/SMS
   - Setup voice processing

## Common Commands

```bash
# View logs
docker-compose logs -f [service]

# Restart service
docker-compose restart [service]

# Execute command in container
docker-compose exec backend npm run [command]

# Access database
docker-compose exec postgres psql -U postgres vnit_hostel_grievance

# Access Redis CLI
docker-compose exec redis redis-cli

# Create backup
./scripts/backup.sh

# Health check
./scripts/health-check.sh
```

## Getting Help

- **Documentation**: Check DEPLOYMENT.md and INFRASTRUCTURE.md
- **Issues**: https://github.com/your-org/vnit-hostel-grievance-system/issues
- **Email**: support@vnitgriefance.com

## What's Next?

- ✅ System is running
- 📝 Configure environment variables for your setup
- 🔐 Setup SSL certificates for production
- 📊 Enable monitoring (see DEPLOYMENT.md)
- 🔄 Setup automated backups
- 🚀 Deploy to production

Happy coding! 🎉
