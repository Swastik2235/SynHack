# Database Setup and Management

This document provides comprehensive information about the database schema, models, and management utilities for the VNIT Hostel Grievance Management System.

## Overview

The system uses PostgreSQL as the primary database with Sequelize ORM for type-safe database operations. The database is designed to handle users, complaints, notifications, and activity logging with proper relationships and indexing.

## Database Schema

### Tables

1. **users** - Stores user information for residents, admins, and workers
2. **complaints** - Stores complaint details with status tracking
3. **notifications** - Manages multi-channel notifications
4. **activity_logs** - Audit trail for all system activities

### Entity Relationships

```
users (1) -----> (N) complaints (user_id)
users (1) -----> (N) complaints (assigned_to)
users (1) -----> (N) notifications (user_id)
users (1) -----> (N) activity_logs (user_id)
complaints (1) -> (N) activity_logs (complaint_id)
```

## Models

### User Model
- **Purpose**: Manages authentication and user profiles
- **Key Features**: 
  - Role-based access (resident, admin, worker)
  - Account lockout mechanism
  - VNIT credential integration
- **Validation**: Email format, phone number pattern, required fields

### Complaint Model
- **Purpose**: Core complaint management with status tracking
- **Key Features**:
  - Emergency detection and prioritization
  - File attachment support
  - Location-based organization
  - Proof of work submission
- **Status Flow**: pending → assigned → in_progress → completed → resolved

### Notification Model
- **Purpose**: Multi-channel notification delivery
- **Key Features**:
  - Push, email, and SMS channels
  - Delivery status tracking
  - Retry mechanism for failed deliveries
  - Expiration handling

### Activity Log Model
- **Purpose**: Comprehensive audit trail
- **Key Features**:
  - Change tracking with before/after values
  - IP address and session logging
  - Metadata support for additional context

## Setup Instructions

### Prerequisites

1. **PostgreSQL 12+** installed and running
2. **Node.js 18+** with npm/yarn
3. **Environment variables** configured

### Environment Configuration

Copy `.env.example` to `.env` and configure:

```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=vnit_hostel_grievance
DB_USER=postgres
DB_PASSWORD=your_password
```

### Database Initialization

1. **Create Database**:
```sql
CREATE DATABASE vnit_hostel_grievance;
CREATE USER vnit_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE vnit_hostel_grievance TO vnit_user;
```

2. **Run Migrations**:
```bash
cd backend
npm run db:migrate
```

3. **Seed Initial Data**:
```bash
npm run db:seed
```

4. **Verify Setup**:
```bash
npm run tsx src/scripts/init-database.ts
```

## Database Management

### Connection Management

The `DatabaseManager` class provides:
- Connection pooling with automatic retry
- Health monitoring
- Transaction management
- Error handling

```typescript
import { dbManager } from './utils/database.js';

// Connect
await dbManager.connect();

// Health check
const health = await dbManager.healthCheck();

// Transaction
await dbManager.withTransaction(async (transaction) => {
  // Your database operations
});
```

### Migrations

Migrations are located in `src/migrations/` and follow the naming convention:
`YYYYMMDDHHMMSS-description.js`

**Create new migration**:
```bash
npx sequelize-cli migration:generate --name add-new-field
```

**Run migrations**:
```bash
npm run db:migrate
```

**Rollback migration**:
```bash
npx sequelize-cli db:migrate:undo
```

### Seeders

Seeders provide initial data for development and testing:

- `demo-users.js` - Creates admin, worker, and resident accounts
- `demo-complaints.js` - Sample complaints with various statuses

**Run all seeders**:
```bash
npm run db:seed
```

**Run specific seeder**:
```bash
npx sequelize-cli db:seed --seed 20241108000001-demo-users.js
```

## Performance Optimization

### Indexing Strategy

1. **Primary Keys**: UUID with B-tree index
2. **Foreign Keys**: Automatic indexing for relationships
3. **Search Fields**: Status, priority, category, role
4. **JSON Fields**: GIN indexes for location and metadata
5. **Timestamps**: Indexes on created_at for chronological queries

### Query Optimization

1. **Use Eager Loading**: Include related models in queries
2. **Limit Results**: Always use pagination for large datasets
3. **Select Specific Fields**: Avoid SELECT * queries
4. **Use Transactions**: For multi-table operations

Example optimized query:
```typescript
const complaints = await Complaint.findAll({
  include: [
    { model: User, as: 'user', attributes: ['name', 'email'] },
    { model: User, as: 'assignedWorker', attributes: ['name'] }
  ],
  attributes: ['id', 'title', 'status', 'priority', 'createdAt'],
  where: { status: 'pending' },
  order: [['priority', 'DESC'], ['createdAt', 'ASC']],
  limit: 20,
  offset: 0
});
```

## Security Considerations

### Data Protection

1. **Password Hashing**: bcrypt with salt rounds
2. **Input Validation**: Sequelize validators and constraints
3. **SQL Injection**: Parameterized queries only
4. **Sensitive Data**: Encrypted storage for PII

### Access Control

1. **Role-based Permissions**: Model-level access control
2. **Row-level Security**: User can only access their own data
3. **Audit Logging**: All changes tracked in activity_logs

## Monitoring and Maintenance

### Health Checks

```typescript
// Database health endpoint
app.get('/health/database', async (req, res) => {
  const health = await dbManager.healthCheck();
  res.json(health);
});
```

### Backup Strategy

1. **Daily Backups**: Automated PostgreSQL dumps
2. **Point-in-time Recovery**: WAL archiving enabled
3. **Testing**: Regular backup restoration tests

### Maintenance Tasks

1. **Vacuum**: Regular table maintenance
2. **Reindex**: Periodic index rebuilding
3. **Statistics**: Update query planner statistics
4. **Log Rotation**: Archive old activity logs

## Troubleshooting

### Common Issues

1. **Connection Timeout**:
   - Check PostgreSQL service status
   - Verify network connectivity
   - Review connection pool settings

2. **Migration Failures**:
   - Check database permissions
   - Verify migration file syntax
   - Review constraint conflicts

3. **Performance Issues**:
   - Analyze slow query logs
   - Check index usage with EXPLAIN
   - Monitor connection pool metrics

### Debug Commands

```bash
# Check database status
npm run tsx src/scripts/init-database.ts

# Test connection
psql -h localhost -U vnit_user -d vnit_hostel_grievance

# View migration status
npx sequelize-cli db:migrate:status
```

## Development Workflow

1. **Model Changes**: Update TypeScript interfaces first
2. **Create Migration**: Generate migration file
3. **Update Seeders**: Modify test data if needed
4. **Test Locally**: Run migrations and verify
5. **Code Review**: Review schema changes
6. **Deploy**: Run migrations in staging/production

## Production Deployment

### Database Configuration

```bash
# Production environment variables
DB_HOST=your-production-host
DB_NAME=vnit_hostel_grievance_prod
DB_SSL=true
DB_POOL_MAX=20
DB_POOL_MIN=5
```

### Deployment Checklist

- [ ] Database server provisioned
- [ ] SSL certificates configured
- [ ] Backup strategy implemented
- [ ] Monitoring alerts set up
- [ ] Connection pooling optimized
- [ ] Security hardening applied
- [ ] Performance baseline established

## API Integration

The database models are designed to work seamlessly with the REST API:

```typescript
// Example: Create complaint with automatic logging
const complaint = await Complaint.create(complaintData);
await ActivityLog.logComplaintAction(
  complaint.id,
  userId,
  'complaint_created',
  null,
  complaint.toJSON()
);
```

This database setup provides a robust foundation for the VNIT Hostel Grievance Management System with proper relationships, indexing, and management utilities.