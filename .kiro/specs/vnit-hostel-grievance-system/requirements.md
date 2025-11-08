# Requirements Document

## Introduction

The VNIT Hostel Grievance Management System is a digital platform designed to streamline the process of reporting, tracking, and resolving hostel-related issues. The system addresses the current inefficiencies in manual complaint handling by providing a centralized, transparent, and role-based solution that connects hostel residents, administrators, and maintenance workers through real-time communication and accountability mechanisms.

## Glossary

- **Grievance_System**: The digital platform for managing hostel complaints and their resolution
- **Resident_Portal**: The web interface used by hostel students to file and track complaints
- **Admin_Panel**: The management console used by hostel authorities to oversee and assign grievances
- **Worker_Panel**: The task management interface used by maintenance staff to update work progress
- **Complaint**: A formal report of an issue or problem submitted by a hostel resident
- **Emergency_Complaint**: A complaint containing keywords indicating urgent situations requiring immediate attention
- **Proof_of_Work**: Evidence (photos, reports) submitted by workers to verify task completion
- **VNIT_Credentials**: Student ID or institute authentication credentials for secure access

## Requirements

### Requirement 1

**User Story:** As a hostel resident, I want to securely access the system using my VNIT credentials, so that I can file complaints and track their progress.

#### Acceptance Criteria

1. WHEN a resident enters valid VNIT_Credentials, THE Grievance_System SHALL authenticate the user and grant access to the Resident_Portal
2. THE Grievance_System SHALL reject access attempts with invalid credentials within 3 seconds
3. WHILE a resident session is active, THE Grievance_System SHALL maintain secure authentication for 2 hours
4. IF authentication fails three consecutive times, THEN THE Grievance_System SHALL temporarily lock the account for 15 minutes
5. THE Grievance_System SHALL log all authentication attempts for security auditing

### Requirement 2

**User Story:** As a hostel resident, I want to file detailed complaints with supporting evidence, so that maintenance staff can understand and resolve my issues effectively.

#### Acceptance Criteria

1. THE Resident_Portal SHALL provide a complaint form with fields for problem type, description, location, and optional image uploads
2. WHEN a resident submits a complaint, THE Grievance_System SHALL assign a unique complaint ID and timestamp
3. THE Grievance_System SHALL validate that complaint descriptions contain at least 10 characters
4. WHERE image evidence is provided, THE Grievance_System SHALL accept common image formats (JPEG, PNG, GIF) up to 5MB per file
5. THE Grievance_System SHALL save all complaint data within 2 seconds of submission

### Requirement 3

**User Story:** As a hostel resident, I want to track the real-time status of my complaints, so that I know the progress of resolution efforts.

#### Acceptance Criteria

1. THE Resident_Portal SHALL display a dashboard showing all submitted complaints with current status
2. THE Grievance_System SHALL update complaint status in real-time as changes occur
3. WHEN complaint status changes, THE Grievance_System SHALL send notifications to the resident within 1 minute
4. THE Grievance_System SHALL maintain status history for each complaint showing timestamps of all changes
5. THE Resident_Portal SHALL allow filtering complaints by status, date, and problem type

### Requirement 4

**User Story:** As a hostel administrator, I want to view and manage all complaints systematically, so that I can ensure efficient resolution and maintain oversight.

#### Acceptance Criteria

1. THE Admin_Panel SHALL display all complaints with filtering options by issue type, urgency, location, and date
2. THE Grievance_System SHALL allow administrators to assign complaints to specific workers
3. WHEN a complaint is assigned, THE Grievance_System SHALL notify the designated worker within 30 seconds
4. THE Admin_Panel SHALL provide performance metrics showing worker response times and resolution rates
5. THE Grievance_System SHALL generate reports on complaint trends and resolution statistics

### Requirement 5

**User Story:** As a hostel administrator, I want to verify completed work through proof submission, so that I can ensure quality and accountability.

#### Acceptance Criteria

1. THE Admin_Panel SHALL display Proof_of_Work submitted by workers for each completed task
2. THE Grievance_System SHALL allow administrators to approve or reject completed work with comments
3. WHEN work is approved, THE Grievance_System SHALL mark the complaint as resolved and notify the resident
4. IF work is rejected, THEN THE Grievance_System SHALL reassign the task and notify the worker with feedback
5. THE Grievance_System SHALL maintain a log of all approval decisions for audit purposes

### Requirement 6

**User Story:** As a maintenance worker, I want to receive and manage my assigned tasks efficiently, so that I can prioritize and complete work systematically.

#### Acceptance Criteria

1. THE Worker_Panel SHALL display all assigned tasks organized by priority and assignment date
2. WHEN a new task is assigned, THE Grievance_System SHALL send immediate notifications to the worker
3. THE Worker_Panel SHALL allow workers to update task status to "In Progress" or "Completed"
4. THE Grievance_System SHALL require Proof_of_Work submission before marking tasks as completed
5. THE Worker_Panel SHALL show task history and performance feedback from administrators

### Requirement 7

**User Story:** As a maintenance worker, I want to submit proof of completed work, so that administrators can verify the quality of my repairs.

#### Acceptance Criteria

1. THE Worker_Panel SHALL provide an interface to upload before and after photos of completed work
2. THE Grievance_System SHALL accept image files up to 10MB and common formats (JPEG, PNG)
3. THE Worker_Panel SHALL allow workers to add text descriptions explaining the work performed
4. WHEN Proof_of_Work is submitted, THE Grievance_System SHALL notify the administrator for review
5. THE Grievance_System SHALL timestamp all proof submissions for tracking purposes

### Requirement 8

**User Story:** As a system user, I want emergency complaints to be automatically prioritized, so that critical issues receive immediate attention.

#### Acceptance Criteria

1. WHEN a complaint contains emergency keywords, THE Grievance_System SHALL automatically classify it as Emergency_Complaint
2. THE Grievance_System SHALL trigger immediate alerts to administrators and relevant workers for Emergency_Complaint within 10 seconds
3. THE Grievance_System SHALL escalate Emergency_Complaint to the highest priority in all queues
4. THE Admin_Panel SHALL highlight Emergency_Complaint with visual indicators and sound alerts
5. THE Grievance_System SHALL maintain a predefined list of emergency keywords including "fire", "water leakage", "short circuit", "medical emergency"

### Requirement 9

**User Story:** As a hostel resident, I want to file complaints using voice input during emergencies, so that I can report issues quickly when typing is not feasible.

#### Acceptance Criteria

1. WHERE voice input is selected, THE Resident_Portal SHALL provide a voice recording interface
2. THE Grievance_System SHALL convert voice recordings to text using speech-to-text technology
3. THE Grievance_System SHALL process voice complaints and file them automatically with transcribed text
4. THE Resident_Portal SHALL provide an emergency button for immediate voice complaint filing
5. WHEN emergency voice complaints are submitted, THE Grievance_System SHALL trigger immediate priority escalation

### Requirement 10

**User Story:** As a system user, I want to receive timely notifications about complaint updates, so that I stay informed about progress and required actions.

#### Acceptance Criteria

1. THE Grievance_System SHALL send push notifications to residents when complaint status changes
2. THE Grievance_System SHALL send email notifications to administrators when new complaints are submitted
3. WHEN Emergency_Complaint are filed, THE Grievance_System SHALL send SMS alerts to designated emergency contacts
4. THE Grievance_System SHALL allow users to configure notification preferences for different event types
5. THE Grievance_System SHALL deliver all notifications within 1 minute of the triggering event