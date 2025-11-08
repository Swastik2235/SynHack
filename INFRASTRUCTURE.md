# Infrastructure Documentation

This document provides detailed information about the infrastructure setup for the VNIT Hostel Grievance Management System.

## Architecture Overview

The system uses a microservices architecture with the following components:

```
┌─────────────────────────────────────────────────────────────┐
│                         Load Balancer                        │
│                      (Nginx / Ingress)                       │
└─────────────────────────────────────────────────────────────┘
                              │
                ┌─────────────┴─────────────┐
                │                           │
        ┌───────▼────────┐         ┌───────▼────────┐
        │   Frontend     │         │    Backend     │
        │   (React)      │         │   (Node.js)    │
        │   Nginx:80     │         │   Port:3001    │
        └────────────────┘         └────────┬───────┘
                                            │
                        ┌───────────────────┼───────────────────┐
                        │                   │                   │
                ┌───────▼────────┐  ┌──────▼──────┐   ┌───────▼────────┐
                │   PostgreSQL   │  │    Redis    │   │  File Storage  │
                │   Port:5432    │  │  Port:6379  │   │   (S3/Local)   │
                └────────────────┘  └─────────────┘   └────────────────┘
```

## Components

### 1. Frontend (React + Nginx)

**Technology Stack:**
- React 18 with TypeScript
- Vite for build tooling
- Nginx for serving static files
- TailwindCSS for styling

**Container Specifications:**
- Base Image: `nginx:alpine`
- Port: 80
- Resources:
  - CPU: 100m - 500m
  - Memory: 128Mi - 512Mi

**Features:**
- Gzip compression
- Static asset caching
- SPA routing support
- Security headers
- Health check endpoint

### 2. Backend (Node.js + Express)

**Technology Stack:**
- Node.js 18 with TypeScript
- Express.js framework
- Sequelize ORM
- Socket.IO for real-time features
- JWT authentication

**Container Specifications:**
- Base Image: `node:18-alpine`
- Port: 3001
- Resources:
  - CPU: 500m - 2000m
  - Memory: 512Mi - 2Gi

**Features:**
- RESTful API
- WebSocket support
- File upload handling
- Background job processing
- Comprehensive logging

### 3. PostgreSQL Database

**Specifications:**
- Version: PostgreSQL 15
- Port: 5432
- Storage: 10Gi (configurable)

**Configuration:**
- Connection pooling enabled
- SSL support
- Automated backups
- Point-in-time recovery

**Indexes:**
```sql
-- Performance indexes
CREATE INDEX idx_complaints_status ON complaints(status);
CREATE INDEX idx_complaints_user_id ON complaints(user_id);
CREATE INDEX idx_complaints_created_at ON complaints(created_at);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
```

### 4. Redis Cache

**Specifications:**
- Version: Redis 7
- Port: 6379
- Storage: 5Gi (configurable)

**Usage:**
- Session storage
- Rate limiting
- Real-time data caching
- Job queue management

**Configuration:**
- Persistence: AOF (Append Only File)
- Eviction policy: allkeys-lru
- Max memory: 512MB (configurable)

## Deployment Environments

### Development

**Purpose:** Local development and testing

**Configuration:**
- Single instance of each service
- SQLite option available
- Hot reload enabled
- Debug logging
- No SSL required

**Access:**
- Frontend: http://localhost:3000
- Backend: http://localhost:3001
- Database: localhost:5432
- Redis: localhost:6379

### Staging

**Purpose:** Pre-production testing and validation

**Configuration:**
- Production-like setup
- Separate database
- SSL enabled
- Monitoring enabled
- Demo data available

**Access:**
- Frontend: https://staging.vnitgriefance.com
- Backend: https://staging-api.vnitgriefance.com

### Production

**Purpose:** Live production environment

**Configuration:**
- High availability setup
- Auto-scaling enabled
- SSL/TLS required
- Full monitoring and alerting
- Automated backups
- Load balancing

**Access:**
- Frontend: https://vnitgriefance.com
- Backend: https://api.vnitgriefance.com

## Scaling Strategy

### Horizontal Scaling

**Backend:**
- Minimum replicas: 3
- Maximum replicas: 10
- Scale trigger: CPU > 70% or Memory > 80%

**Frontend:**
- Minimum replicas: 3
- Maximum replicas: 10
- Scale trigger: CPU > 70%

### Vertical Scaling

**Database:**
- Start: 2 CPU, 2GB RAM
- Scale up based on query performance
- Consider read replicas for heavy read loads

**Redis:**
- Start: 1 CPU, 512MB RAM
- Scale up based on memory usage
- Consider Redis Cluster for high availability

## Monitoring and Observability

### Metrics Collection

**Prometheus Metrics:**
- HTTP request rate and latency
- Database connection pool usage
- Redis memory usage
- System resources (CPU, memory, disk)
- Custom business metrics

**Collection Interval:** 15 seconds

### Log Aggregation

**Loki Configuration:**
- Retention: 31 days
- Ingestion rate: 10MB/s
- Storage: Filesystem

**Log Sources:**
- Application logs (backend)
- Access logs (nginx)
- Error logs (nginx)
- System logs

### Visualization

**Grafana Dashboards:**
1. System Overview
   - Service health status
   - Request rate and errors
   - Response time percentiles

2. Database Metrics
   - Connection pool usage
   - Query performance
   - Slow queries

3. Redis Metrics
   - Memory usage
   - Hit/miss ratio
   - Command statistics

4. Business Metrics
   - Active complaints
   - Response times
   - User activity

### Alerting

**Critical Alerts:**
- Service down (1 minute)
- High error rate (> 5% for 5 minutes)
- Database connection pool exhausted
- Disk space < 10%

**Warning Alerts:**
- High response time (> 2s for 5 minutes)
- High CPU usage (> 80% for 5 minutes)
- High memory usage (> 90% for 5 minutes)
- Redis memory usage (> 90%)

## Security

### Network Security

**Firewall Rules:**
- Allow HTTP/HTTPS (80, 443) from internet
- Allow SSH (22) from specific IPs only
- Database and Redis accessible only from backend
- Internal services on private network

**SSL/TLS:**
- TLS 1.2 and 1.3 only
- Strong cipher suites
- HSTS enabled
- Certificate auto-renewal

### Application Security

**Authentication:**
- JWT tokens with short expiration
- Refresh token rotation
- Account lockout after failed attempts
- Password hashing with bcrypt

**Authorization:**
- Role-based access control (RBAC)
- Resource-level permissions
- API rate limiting

**Data Protection:**
- Input validation and sanitization
- SQL injection prevention
- XSS protection
- CSRF protection
- File upload restrictions

### Secrets Management

**Environment Variables:**
- Stored in Kubernetes Secrets or Docker Secrets
- Never committed to version control
- Rotated regularly

**Sensitive Data:**
- Database credentials
- JWT secrets
- API keys
- Encryption keys

## Backup and Disaster Recovery

### Backup Strategy

**Database Backups:**
- Frequency: Daily at 2 AM
- Retention: 30 days
- Type: Full dump
- Storage: Encrypted S3 bucket

**File Backups:**
- Frequency: Daily at 3 AM
- Retention: 30 days
- Includes: Uploaded files, logs
- Storage: Encrypted S3 bucket

**Redis Backups:**
- Frequency: Daily at 4 AM
- Retention: 7 days
- Type: RDB snapshot

### Disaster Recovery

**Recovery Time Objective (RTO):** 4 hours
**Recovery Point Objective (RPO):** 24 hours

**Recovery Procedures:**
1. Restore database from latest backup
2. Restore Redis data
3. Restore uploaded files
4. Verify data integrity
5. Start services
6. Run health checks

## Performance Optimization

### Caching Strategy

**Redis Caching:**
- Session data: 2 hours TTL
- User data: 15 minutes TTL
- Complaint lists: 5 minutes TTL
- Static data: 1 hour TTL

**HTTP Caching:**
- Static assets: 1 year
- API responses: Conditional (ETag)
- No caching for dynamic data

### Database Optimization

**Connection Pooling:**
- Min connections: 5
- Max connections: 20
- Idle timeout: 10 seconds

**Query Optimization:**
- Proper indexing
- Query result caching
- Pagination for large datasets
- Avoid N+1 queries

### CDN Integration

**Static Assets:**
- Images, CSS, JavaScript
- Served from CDN
- Reduced origin load
- Improved global performance

## Cost Optimization

### Resource Allocation

**Development:**
- Minimal resources
- Shared infrastructure
- Cost: ~$50/month

**Staging:**
- Medium resources
- Separate infrastructure
- Cost: ~$200/month

**Production:**
- High availability
- Auto-scaling
- Cost: ~$500-1000/month

### Cost Reduction Strategies

1. Use spot instances for non-critical workloads
2. Implement auto-scaling to match demand
3. Use reserved instances for predictable workloads
4. Optimize database queries to reduce compute
5. Implement efficient caching
6. Use CDN for static assets
7. Regular cleanup of unused resources

## Maintenance Windows

**Scheduled Maintenance:**
- Day: Sunday
- Time: 2:00 AM - 4:00 AM IST
- Frequency: Monthly
- Notification: 7 days advance

**Emergency Maintenance:**
- As needed for critical issues
- Notification: As soon as possible
- Maximum duration: 2 hours

## Support and Escalation

**Tier 1 - Application Issues:**
- Response time: 4 hours
- Resolution time: 24 hours

**Tier 2 - Infrastructure Issues:**
- Response time: 2 hours
- Resolution time: 8 hours

**Tier 3 - Critical Outages:**
- Response time: 15 minutes
- Resolution time: 2 hours

## Compliance and Auditing

**Audit Logging:**
- All user actions logged
- Admin actions logged with details
- Logs retained for 90 days
- Tamper-proof storage

**Compliance:**
- Data privacy regulations
- Security best practices
- Regular security audits
- Penetration testing (quarterly)

## Future Enhancements

1. **Multi-region deployment** for better availability
2. **Kubernetes migration** for better orchestration
3. **Service mesh** (Istio) for advanced traffic management
4. **Serverless functions** for background jobs
5. **Machine learning** for complaint classification
6. **Mobile app** deployment infrastructure
7. **GraphQL API** as alternative to REST
8. **Real-time analytics** dashboard
