#!/bin/bash

# Deployment script for VNIT Hostel Grievance System
# Usage: ./scripts/deploy.sh [environment]
# Environments: dev, staging, production

set -e

ENVIRONMENT=${1:-dev}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo "🚀 Deploying VNIT Hostel Grievance System to $ENVIRONMENT environment..."

cd "$PROJECT_ROOT"

# Function to check if required tools are installed
check_requirements() {
    echo "📋 Checking requirements..."
    
    if ! command -v docker &> /dev/null; then
        echo "❌ Docker is not installed. Please install Docker first."
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        echo "❌ Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi
    
    echo "✅ All requirements met"
}

# Function to load environment variables
load_env() {
    if [ -f ".env.$ENVIRONMENT" ]; then
        echo "📝 Loading environment variables from .env.$ENVIRONMENT"
        export $(cat ".env.$ENVIRONMENT" | grep -v '^#' | xargs)
    else
        echo "⚠️  Warning: .env.$ENVIRONMENT not found, using default values"
    fi
}

# Function to build Docker images
build_images() {
    echo "🔨 Building Docker images..."
    docker-compose build --no-cache
    echo "✅ Docker images built successfully"
}

# Function to start services
start_services() {
    echo "🚀 Starting services..."
    
    case $ENVIRONMENT in
        dev)
            docker-compose -f docker-compose.dev.yml up -d
            ;;
        staging)
            docker-compose -f docker-compose.yml up -d
            ;;
        production)
            docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
            ;;
        *)
            echo "❌ Unknown environment: $ENVIRONMENT"
            exit 1
            ;;
    esac
    
    echo "✅ Services started successfully"
}

# Function to run database migrations
run_migrations() {
    echo "🗄️  Running database migrations..."
    
    # Wait for database to be ready
    echo "⏳ Waiting for database to be ready..."
    sleep 10
    
    docker-compose exec -T backend npm run db:migrate
    
    echo "✅ Database migrations completed"
}

# Function to seed database (only for dev/staging)
seed_database() {
    if [ "$ENVIRONMENT" != "production" ]; then
        echo "🌱 Seeding database with demo data..."
        docker-compose exec -T backend npm run db:seed
        echo "✅ Database seeded successfully"
    fi
}

# Function to check service health
health_check() {
    echo "🏥 Performing health checks..."
    
    # Wait for services to start
    sleep 15
    
    # Check backend health
    if curl -f http://localhost:3001/health > /dev/null 2>&1; then
        echo "✅ Backend is healthy"
    else
        echo "❌ Backend health check failed"
        exit 1
    fi
    
    # Check frontend health
    if curl -f http://localhost:3000/health > /dev/null 2>&1; then
        echo "✅ Frontend is healthy"
    else
        echo "⚠️  Frontend health check failed (may be normal if using nginx)"
    fi
}

# Function to show deployment info
show_info() {
    echo ""
    echo "=========================================="
    echo "🎉 Deployment completed successfully!"
    echo "=========================================="
    echo ""
    echo "Environment: $ENVIRONMENT"
    echo ""
    echo "Services:"
    echo "  Frontend: http://localhost:3000"
    echo "  Backend:  http://localhost:3001"
    echo "  API Docs: http://localhost:3001/api/v1/docs"
    echo ""
    echo "Database:"
    echo "  PostgreSQL: localhost:5432"
    echo "  Redis:      localhost:6379"
    echo ""
    echo "Useful commands:"
    echo "  View logs:        docker-compose logs -f"
    echo "  Stop services:    docker-compose down"
    echo "  Restart services: docker-compose restart"
    echo "  View status:      docker-compose ps"
    echo ""
}

# Main deployment flow
main() {
    check_requirements
    load_env
    build_images
    start_services
    run_migrations
    seed_database
    health_check
    show_info
}

# Run main function
main
