# VNIT Hostel Grievance Notification System

## Overview

The notification and alert system provides comprehensive multi-channel communication capabilities for the VNIT Hostel Grievance Management System. It supports real-time push notifications, email notifications, SMS alerts, and user preference management.

## Features Implemented

### ✅ Multi-Channel Notification Service
- **Push Notifications**: Real-time WebSocket-based notifications
- **Email Notifications**: Rich HTML email templates with responsive design
- **SMS Notifications**: Text message alerts via Twilio integration
- **Channel Selection**: Users can choose which channels to receive notifications on

### ✅ Real-Time WebSocket Connections
- **Socket.IO Integration**: Full-duplex communication between server and clients
- **User Authentication**: JWT-based authentication for WebSocket connections
- **Room Management**: Role-based and complaint-specific notification rooms
- **Connection Management**: Automatic reconnection and session handling
- **Scalable Architecture**: Redis-backed connection storage for horizontal scaling

### ✅ Notification Preferences Management
- **Granular Control**: Per-notification-type preference settings
- **Channel Preferences**: Individual control over push, email, and SMS channels
- **Quiet Hours**: Configurable do-not-disturb periods with timezone support
- **Emergency Override**: Always receive critical alerts regardless of other settings
- **Bulk Operations**: Update multiple preferences simultaneously

### ✅ SMS Gateway Integration
- **Twilio Integration**: Production-ready SMS delivery via Twilio API
- **Emergency Alerts**: Immediate SMS delivery for critical situations
- **Phone Validation**: International phone number format validation
- **Delivery Status**: SMS delivery confirmation and retry mechanisms
- **Bulk SMS**: Send notifications to multiple recipients efficiently

### ✅ Email Notification Templates
- **Rich HTML Templates**: Professional, responsive email designs
- **Template Variants**: Specialized templates for each notification type
- **Emergency Styling**: High-visibility emergency alert templates
- **Personalization**: User-specific content and branding
- **Multi-format**: Both HTML and plain text versions

## Architecture Components

### Services

#### NotificationService (`/services/notificationService.ts`)
- Central notification orchestration
- Multi-channel delivery coordination
- User preference integration
- Delivery status tracking

#### SocketService (`/services/socketService.ts`)
- WebSocket connection management
- Real-time message delivery
- Room-based broadcasting
- Connection scaling with Redis

#### EmailService (`/services/emailService.ts`)
- SMTP email delivery
- Template generation and rendering
- Attachment support
- Delivery confirmation

#### SMSService (`/services/smsService.ts`)
- Twilio SMS integration
- Message formatting and validation
- Emergency alert prioritization
- Bulk messaging capabilities

#### NotificationPreferenceService (`/services/notificationPreferenceService.ts`)
- User preference management
- Channel selection logic
- Quiet hours enforcement
- Default preference creation

### Models

#### Notification (`/models/Notification.ts`)
- Notification record storage
- Delivery status tracking
- Retry mechanism support
- Priority and channel management

#### NotificationPreference (`/models/NotificationPreference.ts`)
- User preference storage
- Channel configuration
- Quiet hours settings
- Emergency override flags

### API Endpoints

#### Notification Management
- `GET /api/v1/notifications` - Get user notifications with pagination
- `GET /api/v1/notifications/unread-count` - Get unread notification count
- `PUT /api/v1/notifications/:id/read` - Mark notification as read
- `PUT /api/v1/notifications/mark-all-read` - Mark all notifications as read

#### Preference Management
- `GET /api/v1/notifications/preferences` - Get user preferences
- `PUT /api/v1/notifications/preferences` - Update specific preference
- `PUT /api/v1/notifications/preferences/bulk` - Bulk update preferences
- `POST /api/v1/notifications/preferences/reset` - Reset to defaults
- `PUT /api/v1/notifications/preferences/toggle-all` - Enable/disable all
- `PUT /api/v1/notifications/preferences/quiet-hours` - Set quiet hours

## Configuration

### Environment Variables

```bash
# Email Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
EMAIL_FROM_ADDRESS=noreply@vnitgriefance.com
EMAIL_FROM_NAME=VNIT Hostel Grievance System

# SMS Configuration (Twilio)
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# Frontend Configuration
FRONTEND_URL=http://localhost:3000

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
CORS_CREDENTIALS=true
```

### Database Migration

Run the notification preferences migration:
```bash
npm run db:migrate
```

## Usage Examples

### Sending Notifications

```typescript
import notificationService from './services/notificationService.js';

// Send complaint update notification
await notificationService.sendComplaintStatusUpdate(
  'complaint-id',
  'in_progress',
  'user-id',
  { assignedWorker: 'John Doe' }
);

// Send emergency alert
await notificationService.sendEmergencyAlert({
  complaintId: 'emergency-complaint-id',
  priority: 'critical',
  escalationLevel: 5,
  detectedKeywords: ['fire', 'smoke'],
  location: { block: 'A', floor: 2, room: '201' }
});

// Send task assignment
await notificationService.sendTaskAssignment(
  'complaint-id',
  'worker-id',
  24 // estimated hours
);
```

### Managing Preferences

```typescript
import notificationPreferenceService from './services/notificationPreferenceService.js';

// Update user preference
await notificationPreferenceService.updatePreference('user-id', {
  notificationType: 'emergency_alert',
  channels: { push: true, email: true, sms: true },
  isEnabled: true,
  emergencyOverride: true
});

// Set quiet hours
await notificationPreferenceService.setQuietHours('user-id', {
  enabled: true,
  startTime: '22:00',
  endTime: '06:00',
  timezone: 'Asia/Kolkata'
});
```

### WebSocket Integration

```typescript
import socketService from './services/socketService.js';

// Send real-time notification
socketService.sendToUser('user-id', notification);

// Broadcast emergency alert
socketService.sendEmergencyAlert(emergencyAlert);

// Send complaint update to subscribers
socketService.sendComplaintUpdate('complaint-id', updateData);
```

## Notification Types

### Standard Notifications
- **complaint_update**: Status changes, assignments, resolutions
- **task_assigned**: New work assignments for maintenance staff
- **proof_submitted**: Work completion evidence submitted
- **work_approved**: Task completion approved by admin
- **work_rejected**: Task requires revision or rework
- **system_announcement**: General system messages

### Emergency Notifications
- **emergency_alert**: Critical situations requiring immediate attention
- Automatic keyword detection (fire, medical emergency, etc.)
- Escalation levels (1-5) with increasing urgency
- Override user preferences for critical alerts
- Multi-channel delivery (push + email + SMS)

## Template System

### Email Templates
- **Responsive Design**: Mobile-friendly layouts
- **Brand Consistency**: VNIT branding and colors
- **Rich Content**: HTML formatting with images and styling
- **Accessibility**: Screen reader compatible
- **Localization Ready**: Template structure supports multiple languages

### SMS Templates
- **Character Optimization**: Fits within SMS length limits
- **Emergency Formatting**: Clear, urgent messaging for alerts
- **Information Density**: Maximum relevant information in minimal space
- **Unicode Support**: Emoji and special characters for visual impact

## Security Features

### Authentication
- JWT token validation for WebSocket connections
- Role-based access control for notifications
- User isolation (users only see their own notifications)

### Data Protection
- Input validation and sanitization
- SQL injection prevention
- XSS protection in email templates
- Rate limiting on notification endpoints

### Privacy
- User preference encryption
- Secure credential storage
- Audit logging for notification activities

## Performance Optimizations

### Caching
- Redis caching for user preferences
- Connection state management
- Notification template caching

### Scalability
- Horizontal scaling with Redis
- Connection pooling for external services
- Batch processing for bulk notifications
- Async delivery with retry mechanisms

### Monitoring
- Delivery status tracking
- Failed notification retry logic
- Performance metrics collection
- Error logging and alerting

## Integration Points

### Existing Services
- **Authentication Service**: User validation and role checking
- **Complaint Service**: Status updates and assignment notifications
- **Emergency Detection Service**: Automatic alert triggering
- **File Service**: Attachment handling in notifications

### External Services
- **Twilio**: SMS delivery and status tracking
- **SMTP Providers**: Email delivery (Gmail, SendGrid, etc.)
- **Redis**: Session and connection management
- **Database**: Notification and preference storage

## Testing

The notification system includes comprehensive testing capabilities:

```bash
# Run notification system verification
npx tsx src/test-notification-system.ts
```

Tests cover:
- Email template generation
- SMS message formatting
- WebSocket connection management
- Emergency alert processing
- Multi-channel delivery logic

## Deployment Considerations

### Production Setup
1. Configure SMTP credentials for email delivery
2. Set up Twilio account for SMS functionality
3. Configure Redis for WebSocket scaling
4. Set up monitoring and logging
5. Configure SSL/TLS for secure connections

### Environment-Specific Configuration
- Development: Mock services and test credentials
- Staging: Limited real service integration
- Production: Full service integration with monitoring

## Future Enhancements

### Planned Features
- Push notification service integration (FCM/APNS)
- WhatsApp Business API integration
- Voice call notifications for critical alerts
- Advanced analytics and reporting
- Machine learning for notification optimization

### Scalability Improvements
- Message queue integration (RabbitMQ/Apache Kafka)
- Microservice architecture separation
- CDN integration for email assets
- Advanced caching strategies

## Support and Maintenance

### Monitoring
- Notification delivery rates
- Service availability metrics
- User engagement analytics
- Error rate tracking

### Troubleshooting
- Check service configuration
- Verify external service credentials
- Monitor delivery logs
- Test notification preferences

For technical support or feature requests, please refer to the project documentation or contact the development team.