# Security Measures

This document outlines the security measures implemented in the VNIT Hostel Grievance System.

## Table of Contents

1. [Input Validation and Sanitization](#input-validation-and-sanitization)
2. [SQL Injection Prevention](#sql-injection-prevention)
3. [XSS Protection](#xss-protection)
4. [File Upload Security](#file-upload-security)
5. [Data Encryption](#data-encryption)
6. [Authentication and Authorization](#authentication-and-authorization)
7. [Security Headers](#security-headers)
8. [Rate Limiting](#rate-limiting)
9. [Logging and Monitoring](#logging-and-monitoring)

## Input Validation and Sanitization

### Implementation

All user inputs are validated and sanitized before processing:

- **Body Sanitization**: All request body data is sanitized to remove HTML tags and malicious scripts
- **Query Sanitization**: Query parameters are sanitized to prevent injection attacks
- **Parameter Pollution Prevention**: Array parameters are converted to single values

### Validation Rules

- Email addresses must be valid format
- Phone numbers must match Indian format (+91XXXXXXXXXX)
- Student IDs must follow VNIT format (YYYYBCSXXX)
- Passwords must be at least 8 characters with uppercase, lowercase, numbers, and special characters
- File uploads are validated for type, size, and content

## SQL Injection Prevention

### Measures

1. **Parameterized Queries**: All database queries use Sequelize ORM with parameterized queries
2. **Input Validation**: SQL injection patterns are detected and blocked
3. **Whitelist Validation**: Only allowed characters and patterns are accepted

### Blocked Patterns

- SQL keywords (SELECT, INSERT, UPDATE, DELETE, DROP, etc.)
- Comment sequences (--, /*, */)
- Special characters (;, ', ", \)

## XSS Protection

### Client-Side Protection

- Content Security Policy (CSP) headers
- X-XSS-Protection header enabled
- Input sanitization removes script tags and event handlers

### Server-Side Protection

- All user inputs are escaped before storage
- HTML entities are encoded in responses
- Dangerous patterns are detected and removed

## File Upload Security

### Validation

1. **File Type Verification**: Magic number (file signature) verification
2. **Extension Checking**: Dangerous extensions are blocked (.exe, .bat, .sh, etc.)
3. **Content Scanning**: Text files are scanned for suspicious patterns
4. **Size Limits**: Maximum file size of 10MB

### Allowed File Types

- **Images**: JPEG, PNG, GIF, WebP
- **Audio**: MP3, WAV, OGG, WebM
- **Documents**: PDF, Plain Text

### Security Measures

- Files are stored with generated safe filenames
- Suspicious files are quarantined
- Temporary files are cleaned up after 24 hours
- File paths are validated to prevent directory traversal

## Data Encryption

### Encryption Methods

1. **AES-256-GCM**: For sensitive data at rest
2. **bcrypt**: For password hashing (10 rounds)
3. **HMAC-SHA256**: For data integrity verification

### Encrypted Data

- Passwords (hashed with bcrypt)
- Sensitive personal information (optional)
- JWT tokens for authentication

### Key Management

- Encryption keys are stored in environment variables
- Keys are never committed to version control
- Separate keys for different environments

## Authentication and Authorization

### JWT Implementation

- Access tokens expire after 15 minutes
- Refresh tokens expire after 7 days
- Tokens are stored in Redis for revocation
- Blacklist mechanism for logged-out tokens

### Account Security

- Account lockout after 3 failed login attempts (10 seconds)
- Password strength requirements enforced
- Session management with Redis

### Role-Based Access Control (RBAC)

- Three roles: resident, worker, admin
- Middleware enforces role-based permissions
- API endpoints are protected by authentication

## Security Headers

### Implemented Headers

```
Content-Security-Policy: Prevents XSS and injection attacks
X-Frame-Options: DENY - Prevents clickjacking
X-Content-Type-Options: nosniff - Prevents MIME sniffing
X-XSS-Protection: 1; mode=block - Enables XSS filter
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: Restricts browser features
Strict-Transport-Security: Forces HTTPS (production only)
```

### CORS Configuration

- Strict origin checking
- Credentials support with whitelist
- Preflight request handling

## Rate Limiting

### Global Rate Limits

- **Development**: 1000 requests per minute
- **Production**: 100 requests per 15 minutes

### Authentication Rate Limits

- **Development**: 20 attempts per 10 seconds
- **Production**: 5 attempts per 15 minutes

### Per-User Rate Limits

- 100 requests per minute per user
- Configurable per endpoint

## Logging and Monitoring

### Security Logging

- All authentication attempts (success and failure)
- File upload attempts and security scan results
- Suspicious activity detection
- API access with correlation IDs

### Audit Trail

- All database changes are logged
- User actions are tracked
- System events are recorded

### Sensitive Data Handling

- Passwords are never logged
- Tokens are redacted in logs
- Personal information is masked

## Best Practices

### For Developers

1. Never commit sensitive data to version control
2. Use environment variables for configuration
3. Keep dependencies up to date
4. Follow secure coding guidelines
5. Review code for security vulnerabilities

### For Deployment

1. Use HTTPS in production
2. Set strong encryption keys
3. Enable all security headers
4. Configure proper CORS origins
5. Set up monitoring and alerting
6. Regular security audits
7. Keep backups encrypted

### For Users

1. Use strong passwords
2. Don't share credentials
3. Report suspicious activity
4. Keep browser updated
5. Be cautious with file uploads

## Security Checklist

- [x] Input validation and sanitization
- [x] SQL injection prevention
- [x] XSS protection
- [x] File upload security with scanning
- [x] Data encryption (AES-256-GCM)
- [x] Password hashing (bcrypt)
- [x] JWT authentication
- [x] Role-based access control
- [x] Security headers (CSP, HSTS, etc.)
- [x] Rate limiting
- [x] CORS configuration
- [x] Audit logging
- [x] Error handling
- [x] Session management

## Vulnerability Reporting

If you discover a security vulnerability, please email: security@vnitgriefance.com

Do not create public GitHub issues for security vulnerabilities.

## Compliance

This system implements security measures in compliance with:

- OWASP Top 10 security risks
- CWE/SANS Top 25 Most Dangerous Software Errors
- GDPR data protection requirements (where applicable)
- Indian IT Act 2000 and amendments

## Updates and Maintenance

Security measures are regularly reviewed and updated. Check this document for the latest security implementations.

Last Updated: November 8, 2025
