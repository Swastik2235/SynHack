# VNIT Hostel Grievance System - Deployment Guide

This guide provides comprehensive instructions for deploying the VNIT Hostel Grievance Management System across different environments.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Docker Deployment](#docker-deployment)
4. [Kubernetes Deployment](#kubernetes-deployment)
5. [Monitoring Setup](#monitoring-setup)
6. [Backup and Restore](#backup-and-restore)
7. [CI/CD Pipeline](#cicd-pipeline)
8. [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Software

- **Docker**: Version 20.10 or higher
- **Docker Compose**: Version 2.0 or higher
- **Node.js**: Version 18 or higher (for local development)
- **PostgreSQL**: Version 15 or higher
- **Redis**: Version 7 or higher

### Optional Software

- **Kubernetes**: Version 1.24 or higher (for K8s deployment)
- **kubectl**: Latest version
- **Helm**: Version 3 or higher

## Environment Setup

### 1. Clone the Repository

```bash
git clone https://github.com/your-org/vnit-hostel-grievance-system.git
cd vnit-hostel-grievance-system
```

### 2. Configure Environment Variables

Create environment files for each environment:

#### Development Environment

```bash
cp backend/.env.example backend/.env.development
cp frontend/.env.example frontend/.env.development
```

Edit the files with appropriate development values.

#### Staging Environment

```bash
cp .env.staging .env
```

Update with staging-specific values.

#### Production Environment

```bash
cp .env.production .env
```

**Important**: Update all `CHANGE_ME_*` values with strong, secure credentials.

### 3. Generate Security Keys

```bash
# Generate JWT secrets
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Generate encryption key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Docker Deployment

### Development Deployment

For local development with only database and Redis:

```bash
# Start only database and Redis
docker-compose -f docker-compose.dev.yml up -d

# Run backend and frontend locally
npm run dev
```

### Staging/Production Deployment

#### Quick Start

Use the automated deployment script:

```bash
# Make scripts executable
chmod +x scripts/*.sh

# Deploy to staging
./scripts/deploy.sh staging

# Deploy to production
./scripts/deploy.sh production
```

#### Manual Deployment

1. **Build Docker Images**

```bash
docker-compose build
```

2. **Start Services**

For staging:
```bash
docker-compose up -d
```

For production:
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

3. **Run Database Migrations**

```bash
docker-compose exec backend npm run db:migrate
```

4. **Seed Database (Optional - Dev/Staging only)**

```bash
docker-compose exec backend npm run db:seed
```

5. **Verify Deployment**

```bash
# Check service status
docker-compose ps

# Check logs
docker-compose logs -f

# Health check
curl http://localhost:3001/health
curl http://localhost:3000/health
```

### Docker Commands Reference

```bash
# View logs
docker-compose logs -f [service_name]

# Restart services
docker-compose restart [service_name]

# Stop services
docker-compose down

# Stop and remove volumes
docker-compose down -v

# Scale services
docker-compose up -d --scale backend=3

# Execute commands in container
docker-compose exec backend npm run db:migrate
```

## Kubernetes Deployment

### Prerequisites

- Kubernetes cluster (GKE, EKS, AKS, or self-hosted)
- kubectl configured to access your cluster
- Container registry (GitHub Container Registry, Docker Hub, etc.)

### 1. Build and Push Images

```bash
# Login to container registry
docker login ghcr.io

# Build and tag images
docker build -t ghcr.io/your-org/vnit-backend:latest -f backend/Dockerfile .
docker build -t ghcr.io/your-org/vnit-frontend:latest -f frontend/Dockerfile .

# Push images
docker push ghcr.io/your-org/vnit-backend:latest
docker push ghcr.io/your-org/vnit-frontend:latest
```

### 2. Update Kubernetes Configurations

Edit `k8s/secrets.yaml` and `k8s/configmap.yaml` with your values.

### 3. Deploy to Kubernetes

```bash
# Create namespace
kubectl apply -f k8s/namespace.yaml

# Create secrets and config
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/configmap.yaml

# Deploy database and Redis
kubectl apply -f k8s/postgres-deployment.yaml
kubectl apply -f k8s/redis-deployment.yaml

# Wait for database to be ready
kubectl wait --for=condition=ready pod -l app=postgres -n vnit-grievance --timeout=300s

# Deploy backend and frontend
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/frontend-deployment.yaml

# Setup ingress
kubectl apply -f k8s/ingress.yaml
```

### 4. Run Database Migrations

```bash
kubectl exec -it deployment/backend -n vnit-grievance -- npm run db:migrate
```

### 5. Verify Deployment

```bash
# Check pod status
kubectl get pods -n vnit-grievance

# Check services
kubectl get svc -n vnit-grievance

# Check ingress
kubectl get ingress -n vnit-grievance

# View logs
kubectl logs -f deployment/backend -n vnit-grievance
```

### Kubernetes Commands Reference

```bash
# Scale deployment
kubectl scale deployment backend --replicas=5 -n vnit-grievance

# Update image
kubectl set image deployment/backend backend=ghcr.io/your-org/vnit-backend:v2.0.0 -n vnit-grievance

# Rollback deployment
kubectl rollout undo deployment/backend -n vnit-grievance

# View rollout status
kubectl rollout status deployment/backend -n vnit-grievance

# Port forward for debugging
kubectl port-forward svc/backend-service 3001:3001 -n vnit-grievance
```

## Monitoring Setup

### Start Monitoring Stack

```bash
# Start monitoring services
docker-compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d

# Access dashboards
# Grafana: http://localhost:3002 (admin/admin)
# Prometheus: http://localhost:9090
```

### Configure Grafana

1. Login to Grafana at http://localhost:3002
2. Default credentials: admin/admin
3. Change password on first login
4. Datasources are auto-configured
5. Import dashboards from monitoring/grafana/dashboards/

### Alert Configuration

Edit `monitoring/alerts/backend-alerts.yml` to configure alert rules.

## Backup and Restore

### Create Backup

```bash
# Create backup with timestamp
./scripts/backup.sh

# Create backup with custom name
./scripts/backup.sh my-backup-name
```

Backups include:
- PostgreSQL database dump
- Redis data
- Uploaded files
- Environment configurations

### Restore Backup

```bash
# List available backups
ls -lh backups/

# Restore specific backup
./scripts/restore.sh backup-name
```

### Automated Backups

Setup cron job for automated backups:

```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /path/to/vnit-hostel-grievance-system/scripts/backup.sh >> /var/log/vnit-backup.log 2>&1
```

## CI/CD Pipeline

### GitHub Actions

The project includes automated CI/CD pipelines:

- **CI Pipeline** (`.github/workflows/ci.yml`): Runs on every push/PR
  - Linting and type checking
  - Build verification
  - Security scanning
  - Docker build testing

- **CD Pipeline** (`.github/workflows/cd.yml`): Runs on main branch and tags
  - Build and push Docker images
  - Deploy to staging (develop branch)
  - Deploy to production (version tags)

### Setup GitHub Actions

1. **Configure Secrets**

Go to GitHub repository → Settings → Secrets and add:

```
STAGING_HOST=staging.vnitgriefance.com
STAGING_USER=deploy
STAGING_SSH_KEY=<private-key>

PRODUCTION_HOST=vnitgriefance.com
PRODUCTION_USER=deploy
PRODUCTION_SSH_KEY=<private-key>

VITE_API_BASE_URL=https://api.vnitgriefance.com/api/v1
VITE_SOCKET_URL=https://api.vnitgriefance.com

SNYK_TOKEN=<snyk-token> (optional)
```

2. **Deploy Workflow**

```bash
# Deploy to staging
git push origin develop

# Deploy to production
git tag v1.0.0
git push origin v1.0.0
```

## Troubleshooting

### Common Issues

#### 1. Database Connection Failed

```bash
# Check database status
docker-compose ps postgres

# View database logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres
```

#### 2. Redis Connection Failed

```bash
# Check Redis status
docker-compose ps redis

# Test Redis connection
docker-compose exec redis redis-cli ping

# Restart Redis
docker-compose restart redis
```

#### 3. Backend Service Not Starting

```bash
# View backend logs
docker-compose logs backend

# Check environment variables
docker-compose exec backend env

# Restart backend
docker-compose restart backend
```

#### 4. Frontend Not Loading

```bash
# Check nginx configuration
docker-compose exec frontend nginx -t

# View frontend logs
docker-compose logs frontend

# Rebuild frontend
docker-compose build frontend
docker-compose up -d frontend
```

#### 5. High Memory Usage

```bash
# Check resource usage
docker stats

# Restart services
docker-compose restart

# Clean up unused resources
docker system prune -a
```

### Health Checks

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

### Log Locations

- **Backend logs**: `backend/logs/`
- **Nginx logs**: `nginx_logs/` (in Docker volume)
- **Database logs**: Check with `docker-compose logs postgres`
- **Redis logs**: Check with `docker-compose logs redis`

## Security Checklist

Before deploying to production:

- [ ] Change all default passwords
- [ ] Generate strong JWT secrets
- [ ] Configure SSL/TLS certificates
- [ ] Enable firewall rules
- [ ] Setup rate limiting
- [ ] Configure CORS properly
- [ ] Enable database SSL
- [ ] Setup backup automation
- [ ] Configure monitoring alerts
- [ ] Review security headers
- [ ] Enable audit logging
- [ ] Setup intrusion detection

## Performance Optimization

### Database Optimization

```sql
-- Create indexes for frequently queried fields
CREATE INDEX idx_complaints_status ON complaints(status);
CREATE INDEX idx_complaints_user_id ON complaints(user_id);
CREATE INDEX idx_complaints_created_at ON complaints(created_at);
```

### Redis Caching

Configure Redis maxmemory policy:

```bash
docker-compose exec redis redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

### Load Balancing

For production, use nginx load balancer:

```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## Support

For issues and questions:
- GitHub Issues: https://github.com/your-org/vnit-hostel-grievance-system/issues
- Documentation: https://docs.vnitgriefance.com
- Email: support@vnitgriefance.com
