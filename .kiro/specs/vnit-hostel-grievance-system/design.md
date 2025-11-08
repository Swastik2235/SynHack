# Design Document

## Overview

The VNIT Hostel Grievance Management System is designed as a modern web application with a role-based architecture supporting three distinct user types: residents, administrators, and workers. The system employs a microservices approach with real-time communication capabilities, automated emergency detection, and comprehensive notification systems.

## Architecture

### System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        RP[Resident Portal]
        AP[Admin Panel]
        WP[Worker Panel]
    end
    
    subgraph "API Gateway"
        AG[Authentication & Routing]
    end
    
    subgraph "Application Services"
        AS[Auth Service]
        CS[Complaint Service]
        NS[Notification Service]
        ES[Emergency Detection Service]
        FS[File Service]
        VS[Voice Processing Service]
    end
    
    subgraph "Data Layer"
        DB[(PostgreSQL Database)]
        FS_STORE[File Storage]
        CACHE[Redis Cache]
    end
    
    subgraph "External Services"
        SMS[SMS Gateway]
        EMAIL[Email Service]
        STT[Speech-to-Text API]
    end
    
    RP --> AG
    AP --> AG
    WP --> AG
    AG --> AS
    AG --> CS
    AG --> NS
    AG --> ES
    AG --> FS
    AG --> VS
    
    AS --> DB
    CS --> DB
    NS --> SMS
    NS --> EMAIL
    ES --> NS
    FS --> FS_STORE
    VS --> STT
    
    CS --> CACHE
    NS --> CACHE
```

### Technology Stack

- **Frontend**: React.js with TypeScript for type safety and modern UI components
- **Backend**: Node.js with Express.js framework for RESTful APIs
- **Database**: PostgreSQL for relational data with ACID compliance
- **Caching**: Redis for session management and real-time data
- **File Storage**: AWS S3 or local file system for image and document storage
- **Real-time Communication**: Socket.IO for live updates and notifications
- **Authentication**: JWT tokens with refresh token mechanism
- **Voice Processing**: Google Speech-to-Text API or similar service

## Components and Interfaces

### 1. Authentication Service

**Purpose**: Manages user authentication and authorization using VNIT credentials

**Key Components**:
- JWT token generation and validation
- Role-based access control (RBAC)
- Session management with Redis
- Account lockout mechanism for security

**API Endpoints**:
```
POST /auth/login - User authentication
POST /auth/refresh - Token refresh
POST /auth/logout - Session termination
GET /auth/verify - Token validation
```

### 2. Complaint Management Service

**Purpose**: Core service handling complaint lifecycle from creation to resolution

**Key Components**:
- Complaint CRUD operations
- Status tracking and history
- Assignment workflow
- File attachment handling

**API Endpoints**:
```
POST /complaints - Create new complaint
GET /complaints - List complaints (filtered by role)
GET /complaints/:id - Get complaint details
PUT /complaints/:id/status - Update complaint status
POST /complaints/:id/assign - Assign complaint to worker
PUT /complaints/:id/proof - Submit proof of work
```

### 3. Emergency Detection Service

**Purpose**: AI-powered service for identifying and prioritizing emergency complaints

**Key Components**:
- Natural Language Processing for keyword detection
- Emergency classification algorithm
- Automatic escalation triggers
- Priority queue management

**Emergency Keywords Database**:
```
Critical: fire, explosion, gas leak, medical emergency
High: water leakage, short circuit, power outage, structural damage
Medium: heating issues, plumbing problems, electrical faults
```

### 4. Notification Service

**Purpose**: Multi-channel notification system for real-time updates

**Key Components**:
- Push notification handler
- Email notification system
- SMS gateway integration
- Notification preferences management

**Notification Types**:
- Complaint status updates
- Task assignments
- Emergency alerts
- System announcements

### 5. Voice Processing Service

**Purpose**: Handles voice-to-text conversion for emergency complaint filing

**Key Components**:
- Audio file processing
- Speech-to-text conversion
- Text validation and formatting
- Emergency button integration

## Data Models

### User Model
```typescript
interface User {
  id: string;
  studentId: string;
  name: string;
  email: string;
  phone: string;
  hostelBlock: string;
  roomNumber: string;
  role: 'resident' | 'admin' | 'worker';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### Complaint Model
```typescript
interface Complaint {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: 'electrical' | 'plumbing' | 'maintenance' | 'cleaning' | 'emergency';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'resolved' | 'rejected';
  location: {
    block: string;
    floor: number;
    room?: string;
    area?: string;
  };
  attachments: string[];
  assignedTo?: string;
  proofOfWork?: {
    images: string[];
    description: string;
    submittedAt: Date;
  };
  isEmergency: boolean;
  voiceTranscript?: string;
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
}
```

### Notification Model
```typescript
interface Notification {
  id: string;
  userId: string;
  type: 'complaint_update' | 'task_assigned' | 'emergency_alert' | 'system_announcement';
  title: string;
  message: string;
  data: any;
  channels: ('push' | 'email' | 'sms')[];
  isRead: boolean;
  sentAt: Date;
  createdAt: Date;
}
```

### Activity Log Model
```typescript
interface ActivityLog {
  id: string;
  complaintId: string;
  userId: string;
  action: string;
  previousValue?: any;
  newValue?: any;
  timestamp: Date;
  ipAddress: string;
}
```

## Error Handling

### Error Classification
1. **Validation Errors** (400): Invalid input data, missing required fields
2. **Authentication Errors** (401): Invalid credentials, expired tokens
3. **Authorization Errors** (403): Insufficient permissions for requested action
4. **Not Found Errors** (404): Requested resource does not exist
5. **Server Errors** (500): Database failures, external service unavailability

### Error Response Format
```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
    timestamp: Date;
    requestId: string;
  };
}
```

### Error Handling Strategy
- Centralized error handling middleware
- Structured logging with correlation IDs
- Graceful degradation for non-critical features
- Retry mechanisms for external service calls
- User-friendly error messages in the frontend

## Testing Strategy

### Unit Testing
- Service layer business logic testing
- Database model validation
- Utility function testing
- Mock external dependencies

### Integration Testing
- API endpoint testing with real database
- Authentication flow testing
- File upload and processing
- Notification delivery verification

### End-to-End Testing
- Complete user workflows (complaint filing to resolution)
- Cross-role interaction scenarios
- Emergency detection and escalation
- Voice complaint processing

### Performance Testing
- Load testing for concurrent users
- Database query optimization
- File upload performance
- Real-time notification delivery

### Security Testing
- Authentication and authorization
- Input validation and sanitization
- File upload security
- SQL injection prevention
- XSS protection

## Security Considerations

### Authentication & Authorization
- JWT tokens with short expiration times
- Refresh token rotation
- Role-based access control
- Account lockout after failed attempts

### Data Protection
- Input validation and sanitization
- SQL injection prevention
- XSS protection with Content Security Policy
- File upload restrictions and scanning

### Privacy & Compliance
- Personal data encryption at rest
- Secure file storage with access controls
- Audit logging for compliance
- Data retention policies

## Performance Optimization

### Caching Strategy
- Redis for session data and frequently accessed complaints
- Database query result caching
- Static asset caching with CDN
- API response caching for read-heavy operations

### Database Optimization
- Proper indexing on frequently queried fields
- Connection pooling for database connections
- Query optimization and monitoring
- Database partitioning for large datasets

### Real-time Features
- WebSocket connections for live updates
- Event-driven architecture for notifications
- Efficient message queuing
- Connection management and scaling

## Deployment Architecture

### Environment Setup
- Development: Local development with Docker containers
- Staging: Cloud deployment for testing and validation
- Production: Scalable cloud infrastructure with load balancing

### Infrastructure Components
- Load balancer for high availability
- Auto-scaling groups for traffic management
- Database clustering for reliability
- File storage with backup and replication
- Monitoring and logging infrastructure