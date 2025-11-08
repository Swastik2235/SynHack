#!/bin/bash

# Health check script for VNIT Hostel Grievance System
# Usage: ./scripts/health-check.sh

set -e

BACKEND_URL=${BACKEND_URL:-http://localhost:3001}
FRONTEND_URL=${FRONTEND_URL:-http://localhost:3000}

echo "🏥 Running health checks..."
echo ""

# Function to check service health
check_service() {
    local name=$1
    local url=$2
    
    echo -n "Checking $name... "
    
    if curl -f -s -o /dev/null -w "%{http_code}" "$url" | grep -q "200"; then
        echo "✅ Healthy"
        return 0
    else
        echo "❌ Unhealthy"
        return 1
    fi
}

# Function to check database
check_database() {
    echo -n "Checking PostgreSQL... "
    
    if docker-compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
        echo "✅ Healthy"
        return 0
    else
        echo "❌ Unhealthy"
        return 1
    fi
}

# Function to check Redis
check_redis() {
    echo -n "Checking Redis... "
    
    if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
        echo "✅ Healthy"
        return 0
    else
        echo "❌ Unhealthy"
        return 1
    fi
}

# Run health checks
FAILED=0

check_service "Backend" "$BACKEND_URL/health" || FAILED=$((FAILED + 1))
check_service "Frontend" "$FRONTEND_URL/health" || FAILED=$((FAILED + 1))
check_database || FAILED=$((FAILED + 1))
check_redis || FAILED=$((FAILED + 1))

echo ""

if [ $FAILED -eq 0 ]; then
    echo "=========================================="
    echo "✅ All services are healthy!"
    echo "=========================================="
    exit 0
else
    echo "=========================================="
    echo "❌ $FAILED service(s) failed health check"
    echo "=========================================="
    exit 1
fi
