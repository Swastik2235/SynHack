# Admin Panel Documentation

## Overview

The Admin Panel provides comprehensive tools for hostel administrators to manage complaints, monitor performance, and oversee system users.

## Features

### 1. Admin Dashboard (`/admin/dashboard`)

**Complaint Management:**
- View all complaints with advanced filtering options
- Filter by status, category, priority, and search terms
- Emergency-only filter for critical issues
- Real-time updates via WebSocket

**Emergency Alert System:**
- Visual alerts with red banner and animation
- Audio alerts for emergency complaints
- Browser notifications (requires permission)
- Immediate notification when emergency complaints are filed

**Statistics Overview:**
- Total complaints count
- Pending complaints
- In-progress complaints
- Resolved complaints
- Category breakdown
- Priority breakdown

**Complaint Actions:**
- Assign workers to pending complaints
- Review proof of work for completed tasks
- View detailed complaint information
- Expand/collapse complaint details

### 2. Performance Metrics (`/admin/metrics`)

**Overall Statistics:**
- Total complaints processed
- Resolved complaints count
- Average resolution time
- Active workers count

**Category & Priority Analysis:**
- Visual breakdown by complaint category
- Priority distribution with color-coded bars
- Percentage calculations

**Worker Performance Table:**
- Individual worker statistics
- Total assigned tasks
- Completed vs pending tasks
- Completion rate with visual progress bar
- Average completion time
- Performance rating (1-5 stars)

### 3. User Management (`/admin/users`)

**User Overview:**
- List all system users
- Filter by role (resident, worker, admin)
- Search by name, email, or student ID
- User statistics dashboard

**User Actions:**
- Create new users
- Edit existing user details
- Activate/deactivate user accounts
- Delete users (with confirmation)

**User Form Fields:**
- Full name
- Student ID
- Email address
- Phone number
- Hostel block
- Room number
- Role assignment
- Active status toggle

### 4. Proof of Work Review (`/admin/complaint/:id/review`)

**Review Interface:**
- View complaint details
- Display worker's description
- Image gallery with thumbnails
- Main image viewer

**Review Actions:**
- Approve work (marks complaint as resolved)
- Reject work (reassigns to worker with feedback)
- Provide feedback comments
- Automatic notifications to worker and resident

## Real-Time Features

### WebSocket Events

The admin panel listens for:
- `emergency_alert` - New emergency complaints
- `complaint_updated` - Status changes
- `complaint_created` - New complaints filed

### Emergency Alert Behavior

When an emergency complaint is detected:
1. Audio alert plays automatically
2. Browser notification appears (if permitted)
3. Red banner displays at top of dashboard
4. Complaint appears at top of list
5. Visual pulse animation on alert banner

## API Integration

### Admin Service Endpoints

```typescript
// Complaint Management
GET /admin/complaints - Get all complaints with filters
PUT /admin/complaints/:id/assign - Assign worker
PUT /admin/complaints/:id/proof/review - Review proof of work

// Statistics
GET /admin/stats/complaints - Get complaint statistics
GET /admin/stats/workers - Get worker performance data

// User Management
GET /admin/users - Get all users
POST /admin/users - Create new user
PUT /admin/users/:id - Update user
DELETE /admin/users/:id - Delete user
PUT /admin/users/:id/status - Toggle user status
```

## Access Control

- Admin routes require `role: 'admin'`
- Protected by `ProtectedRoute` component with `requiredRole` prop
- Non-admin users are redirected to appropriate dashboard
- Role-based sidebar navigation

## UI Components

### Reusable Components

1. **AdminComplaintRow** - Expandable complaint list item
2. **AssignWorkerModal** - Worker assignment dialog
3. **UserFormModal** - User create/edit form
4. **AdminSidebar** - Admin navigation menu
5. **AdminLayout** - Admin page wrapper with sidebar

### Styling

- Tailwind CSS for consistent design
- Color-coded status badges
- Priority indicators
- Responsive grid layouts
- Hover effects and transitions

## Browser Notifications

To enable emergency alerts:
1. Browser will request notification permission on first load
2. User must grant permission for audio and visual alerts
3. Notifications work even when tab is not active
4. Requires HTTPS in production

## Performance Considerations

- Query caching with React Query
- Automatic refetch intervals (10-60 seconds)
- Optimistic updates for better UX
- Lazy loading for large datasets
- Efficient WebSocket connection management

## Future Enhancements

- Export reports to PDF/Excel
- Advanced analytics dashboard
- Bulk operations for complaints
- Custom notification preferences
- Role-based permission granularity
- Audit log viewer
