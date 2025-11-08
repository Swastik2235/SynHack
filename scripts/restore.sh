#!/bin/bash

# Restore script for VNIT Hostel Grievance System
# Usage: ./scripts/restore.sh [backup_name]

set -e

if [ -z "$1" ]; then
    echo "❌ Error: Backup name is required"
    echo "Usage: ./scripts/restore.sh [backup_name]"
    exit 1
fi

BACKUP_NAME=$1
BACKUP_FILE="backups/$BACKUP_NAME.tar.gz"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo "♻️  Restoring backup: $BACKUP_NAME"

cd "$PROJECT_ROOT"

# Check if backup exists
if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Error: Backup file not found: $BACKUP_FILE"
    exit 1
fi

# Extract backup
echo "📦 Extracting backup archive..."
tar -xzf "$BACKUP_FILE" -C backups
BACKUP_DIR="backups/$BACKUP_NAME"

# Confirm restoration
echo ""
echo "⚠️  WARNING: This will overwrite current data!"
read -p "Are you sure you want to restore this backup? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "❌ Restoration cancelled"
    rm -rf "$BACKUP_DIR"
    exit 0
fi

# Stop services
echo "🛑 Stopping services..."
docker-compose down

# Restore database
echo "🗄️  Restoring PostgreSQL database..."
docker-compose up -d postgres
sleep 10
docker-compose exec -T postgres psql -U postgres -c "DROP DATABASE IF EXISTS vnit_hostel_grievance;"
docker-compose exec -T postgres psql -U postgres -c "CREATE DATABASE vnit_hostel_grievance;"
docker-compose exec -T postgres psql -U postgres vnit_hostel_grievance < "$BACKUP_DIR/database.sql"
echo "✅ Database restored"

# Restore Redis data
echo "🗄️  Restoring Redis data..."
docker-compose up -d redis
sleep 5
docker cp "$BACKUP_DIR/redis-dump.rdb" vnit-redis:/data/dump.rdb
docker-compose restart redis
echo "✅ Redis data restored"

# Restore uploaded files
echo "📁 Restoring uploaded files..."
docker-compose up -d backend
sleep 5
docker cp "$BACKUP_DIR/uploads" vnit-backend:/app/backend/
echo "✅ Files restored"

# Start all services
echo "🚀 Starting all services..."
docker-compose up -d
sleep 10

# Health check
echo "🏥 Performing health check..."
if curl -f http://localhost:3001/health > /dev/null 2>&1; then
    echo "✅ Backend is healthy"
else
    echo "❌ Backend health check failed"
fi

# Cleanup
rm -rf "$BACKUP_DIR"

echo ""
echo "=========================================="
echo "✅ Restoration completed successfully!"
echo "=========================================="
echo ""
