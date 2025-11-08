# Makefile for VNIT Hostel Grievance System
# Provides convenient commands for deployment and management

.PHONY: help install build dev start stop restart logs clean backup restore health deploy-dev deploy-staging deploy-prod

# Default target
help:
	@echo "VNIT Hostel Grievance System - Deployment Commands"
	@echo ""
	@echo "Development:"
	@echo "  make install        - Install all dependencies"
	@echo "  make dev            - Start development environment"
	@echo "  make build          - Build all applications"
	@echo ""
	@echo "Docker Operations:"
	@echo "  make start          - Start all services"
	@echo "  make stop           - Stop all services"
	@echo "  make restart        - Restart all services"
	@echo "  make logs           - View logs from all services"
	@echo "  make logs-backend   - View backend logs"
	@echo "  make logs-frontend  - View frontend logs"
	@echo ""
	@echo "Database:"
	@echo "  make db-migrate     - Run database migrations"
	@echo "  make db-seed        - Seed database with demo data"
	@echo "  make db-reset       - Reset database (drop and recreate)"
	@echo ""
	@echo "Deployment:"
	@echo "  make deploy-dev     - Deploy to development"
	@echo "  make deploy-staging - Deploy to staging"
	@echo "  make deploy-prod    - Deploy to production"
	@echo ""
	@echo "Maintenance:"
	@echo "  make backup         - Create backup"
	@echo "  make restore        - Restore from backup"
	@echo "  make health         - Run health checks"
	@echo "  make clean          - Clean up containers and volumes"
	@echo ""
	@echo "Monitoring:"
	@echo "  make monitor-start  - Start monitoring stack"
	@echo "  make monitor-stop   - Stop monitoring stack"
	@echo ""

# Development
install:
	@echo "📦 Installing dependencies..."
	npm install
	@echo "✅ Dependencies installed"

build:
	@echo "🔨 Building applications..."
	npm run build
	@echo "✅ Build completed"

dev:
	@echo "🚀 Starting development environment..."
	docker-compose -f docker-compose.dev.yml up -d
	npm run dev

# Docker operations
start:
	@echo "🚀 Starting all services..."
	docker-compose up -d
	@echo "✅ Services started"

stop:
	@echo "🛑 Stopping all services..."
	docker-compose down
	@echo "✅ Services stopped"

restart:
	@echo "🔄 Restarting all services..."
	docker-compose restart
	@echo "✅ Services restarted"

logs:
	docker-compose logs -f

logs-backend:
	docker-compose logs -f backend

logs-frontend:
	docker-compose logs -f frontend

logs-db:
	docker-compose logs -f postgres

logs-redis:
	docker-compose logs -f redis

# Database operations
db-migrate:
	@echo "🗄️  Running database migrations..."
	docker-compose exec backend npm run db:migrate
	@echo "✅ Migrations completed"

db-seed:
	@echo "🌱 Seeding database..."
	docker-compose exec backend npm run db:seed
	@echo "✅ Database seeded"

db-reset:
	@echo "⚠️  Resetting database..."
	docker-compose down -v
	docker-compose up -d postgres
	sleep 10
	$(MAKE) db-migrate
	@echo "✅ Database reset completed"

# Deployment
deploy-dev:
	@echo "🚀 Deploying to development..."
	chmod +x scripts/deploy.sh
	./scripts/deploy.sh dev

deploy-staging:
	@echo "🚀 Deploying to staging..."
	chmod +x scripts/deploy.sh
	./scripts/deploy.sh staging

deploy-prod:
	@echo "🚀 Deploying to production..."
	chmod +x scripts/deploy.sh
	./scripts/deploy.sh production

# Maintenance
backup:
	@echo "💾 Creating backup..."
	chmod +x scripts/backup.sh
	./scripts/backup.sh

restore:
	@echo "♻️  Restoring backup..."
	@read -p "Enter backup name: " backup_name; \
	chmod +x scripts/restore.sh; \
	./scripts/restore.sh $$backup_name

health:
	@echo "🏥 Running health checks..."
	chmod +x scripts/health-check.sh
	./scripts/health-check.sh

clean:
	@echo "🧹 Cleaning up..."
	docker-compose down -v
	docker system prune -f
	@echo "✅ Cleanup completed"

# Monitoring
monitor-start:
	@echo "📊 Starting monitoring stack..."
	docker-compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d
	@echo "✅ Monitoring started"
	@echo "Grafana: http://localhost:3002"
	@echo "Prometheus: http://localhost:9090"

monitor-stop:
	@echo "🛑 Stopping monitoring stack..."
	docker-compose -f docker-compose.monitoring.yml down
	@echo "✅ Monitoring stopped"

# Docker build
docker-build:
	@echo "🔨 Building Docker images..."
	docker-compose build
	@echo "✅ Docker images built"

docker-push:
	@echo "📤 Pushing Docker images..."
	docker-compose push
	@echo "✅ Docker images pushed"

# Testing
test:
	@echo "🧪 Running tests..."
	npm run test
	@echo "✅ Tests completed"

# Linting
lint:
	@echo "🔍 Running linters..."
	npm run lint
	@echo "✅ Linting completed"

lint-fix:
	@echo "🔧 Fixing lint issues..."
	npm run lint:fix
	@echo "✅ Lint fixes applied"

# Security
security-scan:
	@echo "🔒 Running security scan..."
	npm audit
	@echo "✅ Security scan completed"

# Status
status:
	@echo "📊 Service Status:"
	@docker-compose ps

# Shell access
shell-backend:
	docker-compose exec backend sh

shell-frontend:
	docker-compose exec frontend sh

shell-db:
	docker-compose exec postgres psql -U postgres vnit_hostel_grievance

shell-redis:
	docker-compose exec redis redis-cli
