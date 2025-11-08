# WebSocket Real-Time Communication Implementation

## Overview

This document describes the real-time communication system implemented using Socket.IO for the VNIT Hostel Grievance Management System.

## Architecture

### Backend (Socket.IO Server)

The WebSocket server is implemented in `backend/src/services/socketService.ts` and provides:

- **Authentication**: JWT-based authentication for all socket connections
- **Room Management**: Role-based and complaint-specific rooms for targeted messaging
- **Connection Tracking**: Redis-backed connection storage for scalability
- **Event Handling**: Comprehensive event system for real-time updates

### Frontend (Socket.IO Client)

The WebSocket client is implemented in `frontend/src/contexts/SocketContext.tsx` and provides:

- **Auto-reconnection**: Automatic reconnection on connection loss
- **Event Listeners**: Handlers for all real-time events
- **Custom Hooks**: Reusable hooks for specific use cases
- **Browser Notifications**: Native browser notifications for important alerts

## Features Implemented

### 1. Real-Time Complaint Status Updates

**Backend Events:**
- `complaint-update`: General complaint updates
- `complaint-status-changed`: Specific status change notifications

**Frontend Integration:**
- `useComplaintUpdates` hook for subscribing to complaint updates
- Automatic UI refresh when status changes
- Toast notifications for status updates

**Usage Example:**
```typescript
useComplaintUpdates({
  complaintId: '123',
  autoSubscribe: true,
  onUpdate: (data) => {
    console.log('Complaint updated:', data);
  },
  onStatusChange: (data) => {
    console.log('Status changed:', data);
  },
});
```

### 2. Live Task Assignment Notifications

**Backend Events:**
- `task-assignment`: Real-time task assignment to workers

**Frontend Integration:**
- `useTaskAssignments` hook for workers
- Automatic dashboard refresh on new assignments
- Push notifications for new tasks

**Usage Example:**
```typescript
useTaskAssignments({
  onlyForCurrentUser: true,
  onTaskAssigned: (data) => {
    showNotification('New task assigned!');
  },
});
```

### 3. Emergency Alert Broadcasting

**Backend Events:**
- `emergency-alert`: Critical emergency broadcasts to all users

**Frontend Integration:**
- `useEmergencyAlerts` hook for handling alerts
- `EmergencyAlertBanner` component for visual display
- Audio alerts for critical emergencies
- Browser notifications with high priority

**Usage Example:**
```typescript
useEmergencyAlerts({
  playSound: true,
  showBrowserNotification: true,
  onAlert: (alert) => {
    console.log('Emergency:', alert);
  },
});
```

### 4. Proof of Work Notifications

**Backend Events:**
- `proof_submitted`: Notifications when workers submit proof

**Frontend Integration:**
- Automatic notifications to admins
- Real-time dashboard updates

## Socket Events Reference

### Client → Server Events

| Event | Description | Payload |
|-------|-------------|---------|
| `complaint:subscribe` | Subscribe to complaint updates | `{ complaintId: string }` |
| `complaint:unsubscribe` | Unsubscribe from complaint | `{ complaintId: string }` |
| `notification:read` | Mark notification as read | `{ notificationId: string }` |
| `notification:unread-count` | Get unread count | - |

### Server → Client Events

| Event | Description | Payload |
|-------|-------------|---------|
| `connected` | Connection confirmation | `{ message, userId, role, timestamp }` |
| `notification` | General notification | `Notification` object |
| `emergency-alert` | Emergency broadcast | `EmergencyAlert` object |
| `complaint-update` | Complaint updated | `{ complaintId, status, message, ... }` |
| `complaint-status-changed` | Status changed | `{ complaintId, oldStatus, newStatus, ... }` |
| `task-assignment` | Task assigned | `{ workerId, taskData, timestamp }` |
| `proof_submitted` | Proof submitted | `{ complaintId, workerId, ... }` |
| `system-announcement` | System message | `{ title, message, type, timestamp }` |

## Room Structure

### Role-Based Rooms
- `role:resident` - All residents
- `role:admin` - All administrators
- `role:worker` - All workers

### User-Specific Rooms
- `user:{userId}` - Individual user room

### Complaint-Specific Rooms
- `complaint:{complaintId}` - Subscribers to specific complaint

## Connection Management

### Authentication
All socket connections require JWT authentication:
```typescript
const socket = io(API_URL, {
  auth: {
    token: localStorage.getItem('accessToken'),
  },
});
```

### Connection Tracking
- Connections stored in Redis for horizontal scaling
- Automatic cleanup on disconnect
- Support for multiple connections per user

### Reconnection Strategy
- Automatic reconnection with exponential backoff
- Session restoration on reconnect
- Pending notification delivery

## Integration Points

### Complaint Service
- Status updates trigger real-time notifications
- Assignment triggers worker notifications
- Proof submission triggers admin notifications

### Notification Service
- Emergency alerts broadcast in real-time
- Push notifications sent via WebSocket
- Fallback to email/SMS if user offline

### Emergency Detection Service
- Automatic emergency alert broadcasting
- Priority-based notification channels
- Location-based recipient selection

## UI Components

### ConnectionStatus
Displays real-time connection status in the header.

### EmergencyAlertBanner
Shows emergency alerts at the top of the page with:
- Visual indicators (color-coded by priority)
- Audio alerts for critical emergencies
- Dismissible interface
- Multiple alert queue

### Custom Hooks
- `useComplaintUpdates`: Subscribe to complaint updates
- `useTaskAssignments`: Handle task assignments
- `useEmergencyAlerts`: Manage emergency alerts

## Performance Considerations

### Scalability
- Redis-backed connection storage
- Room-based message targeting
- Efficient event filtering

### Optimization
- Automatic reconnection with backoff
- Connection pooling
- Event debouncing where appropriate

### Monitoring
- Connection count tracking
- Event delivery metrics
- Error logging and reporting

## Testing

### Manual Testing
1. Open multiple browser windows with different users
2. Create/update complaints and verify real-time updates
3. Assign tasks and verify worker notifications
4. Create emergency complaints and verify alerts

### Load Testing
- Test with multiple concurrent connections
- Verify message delivery under load
- Monitor memory and CPU usage

## Security

### Authentication
- JWT token validation on connection
- User verification against database
- Automatic disconnection for invalid users

### Authorization
- Role-based room access
- User-specific message filtering
- Complaint subscription validation

### Data Protection
- Encrypted WebSocket connections (WSS in production)
- Message payload validation
- Rate limiting on events

## Deployment

### Environment Variables
```env
CORS_ORIGIN=http://localhost:3000
JWT_SECRET=your-secret-key
REDIS_URL=redis://localhost:6379
```

### Production Considerations
- Use WSS (WebSocket Secure) protocol
- Configure CORS properly
- Set up Redis cluster for scaling
- Monitor connection metrics
- Implement rate limiting

## Troubleshooting

### Connection Issues
- Verify JWT token is valid
- Check CORS configuration
- Ensure Redis is running
- Check firewall rules

### Message Delivery
- Verify user is connected
- Check room subscriptions
- Review event payload format
- Monitor server logs

### Performance Issues
- Check Redis connection
- Monitor connection count
- Review event frequency
- Optimize room usage

## Future Enhancements

1. **Message Persistence**: Store messages for offline users
2. **Typing Indicators**: Show when admins are responding
3. **Read Receipts**: Track message read status
4. **Presence System**: Show online/offline status
5. **Chat System**: Direct messaging between users
6. **File Sharing**: Real-time file upload progress
7. **Video Calls**: WebRTC integration for emergencies
8. **Analytics**: Real-time dashboard metrics

## References

- [Socket.IO Documentation](https://socket.io/docs/)
- [Redis Documentation](https://redis.io/documentation)
- [WebSocket Protocol](https://tools.ietf.org/html/rfc6455)
