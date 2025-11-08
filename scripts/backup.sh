#!/bin/bash

# Backup script for VNIT Hostel Grievance System
# Usage: ./scripts/backup.sh [backup_name]

set -e

BACKUP_NAME=${1:-$(date +%Y%m%d_%H%M%S)}
BACKUP_DIR="backups/$BACKUP_NAME"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo "💾 Creating backup: $BACKUP_NAME"

cd "$PROJECT_ROOT"

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Backup database
echo "📦 Backing up PostgreSQL database..."
docker-compose exec -T postgres pg_dump -U postgres vnit_hostel_grievance > "$BACKUP_DIR/database.sql"
echo "✅ Database backup completed"

# Backup Redis data
echo "📦 Backing up Redis data..."
docker-compose exec -T redis redis-cli SAVE
docker cp vnit-redis:/data/dump.rdb "$BACKUP_DIR/redis-dump.rdb"
echo "✅ Redis backup completed"

# Backup uploaded files
echo "📦 Backing up uploaded files..."
docker cp vnit-backend:/app/backend/uploads "$BACKUP_DIR/uploads"
echo "✅ Files backup completed"

# Backup environment configuration
echo "📦 Backing up configuration..."
cp backend/.env "$BACKUP_DIR/backend.env" 2>/dev/null || echo "⚠️  Backend .env not found"
cp frontend/.env "$BACKUP_DIR/frontend.env" 2>/dev/null || echo "⚠️  Frontend .env not found"
echo "✅ Configuration backup completed"

# Create backup archive
echo "🗜️  Creating backup archive..."
tar -czf "$BACKUP_DIR.tar.gz" -C backups "$BACKUP_NAME"
rm -rf "$BACKUP_DIR"
echo "✅ Backup archive created: $BACKUP_DIR.tar.gz"

# Show backup info
BACKUP_SIZE=$(du -h "$BACKUP_DIR.tar.gz" | cut -f1)
echo ""
echo "=========================================="
echo "✅ Backup completed successfully!"
echo "=========================================="
echo ""
echo "Backup file: $BACKUP_DIR.tar.gz"
echo "Backup size: $BACKUP_SIZE"
echo ""
echo "To restore this backup, run:"
echo "  ./scripts/restore.sh $BACKUP_NAME"
echo ""
