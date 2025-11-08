# Security Setup Guide

This guide will help you set up the security features of the VNIT Hostel Grievance System.

## Quick Start

### 1. Generate Security Keys

Run the key generation script to create secure encryption keys:

```bash
npm run generate-keys
```

This will generate:
- `ENCRYPTION_KEY`: For encrypting sensitive data
- `JWT_SECRET`: For signing access tokens
- `JWT_REFRESH_SECRET`: For signing refresh tokens

### 2. Update Environment Variables

Copy the generated keys to your `.env` file:

```bash
cp .env.example .env
```

Then update the following variables with the generated keys:

```env
ENCRYPTION_KEY=your-generated-encryption-key
JWT_SECRET=your-generated-jwt-secret
JWT_REFRESH_SECRET=your-generated-jwt-refresh-secret
```

### 3. Configure Security Settings

Update these security-related environment variables:

```env
# Security Configuration
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
CORS_CREDENTIALS=true
```

## Security Features

### Input Validation and Sanitization

All user inputs are automatically validated and sanitized:

- **XSS Protection**: HTML tags and scripts are removed
- **SQL Injection Prevention**: Malicious SQL patterns are blocked
- **Parameter Pollution**: Array parameters are normalized

### File Upload Security

File uploads are secured with multiple layers:

1. **Type Validation**: Only allowed MIME types are accepted
2. **Magic Number Verification**: File content is verified against declared type
3. **Malware Scanning**: Files are scanned for suspicious patterns
4. **Size Limits**: Maximum 10MB per file
5. **Quarantine**: Suspicious files are isolated

### Data Encryption

Sensitive data is encrypted using AES-256-GCM:

```typescript
import { encrypt, decrypt } from './utils/encryption';

// Encrypt sensitive data
const encrypted = encrypt('sensitive data');

// Decrypt when needed
const decrypted = decrypt(encrypted);
```

### Password Security

Passwords are hashed using bcrypt with 10 rounds:

```typescript
import { hashPassword, comparePassword } from './utils/encryption';

// Hash password
const hash = await hashPassword('user-password');

// Verify password
const isValid = await comparePassword('user-password', hash);
```

## Security Headers

The following security headers are automatically set:

- **Content-Security-Policy**: Prevents XSS and injection attacks
- **X-Frame-Options**: Prevents clickjacking
- **X-Content-Type-Options**: Prevents MIME sniffing
- **X-XSS-Protection**: Enables browser XSS filter
- **Strict-Transport-Security**: Forces HTTPS (production only)

## Rate Limiting

Rate limiting is configured at multiple levels:

### Global Rate Limit
- Development: 1000 requests/minute
- Production: 100 requests/15 minutes

### Authentication Rate Limit
- Development: 20 attempts/10 seconds
- Production: 5 attempts/15 minutes

### Custom Rate Limiting

You can add custom rate limits to specific routes:

```typescript
import { checkUserRateLimit } from './middleware/inputValidation';

// In your route handler
if (!checkUserRateLimit(userId, 50, 60000)) {
  throw new AppError('Rate limit exceeded', 429);
}
```

## File Upload Configuration

### Allowed File Types

**Images**: JPEG, PNG, GIF, WebP
**Audio**: MP3, WAV, OGG, WebM
**Documents**: PDF, Plain Text

### Upload Middleware

Use the secure upload middleware in your routes:

```typescript
import { uploadComplaintAttachments, uploadProofImages, uploadVoiceRecording } from './middleware/secureFileUpload';

// For complaint attachments (max 5 files)
router.post('/complaints', uploadComplaintAttachments, createComplaint);

// For proof of work (max 3 images)
router.post('/proof', uploadProofImages, submitProof);

// For voice recordings (1 file)
router.post('/voice', uploadVoiceRecording, processVoice);
```

## Validation Functions

### Email Validation

```typescript
import { validateEmail } from './middleware/inputValidation';

if (!validateEmail(email)) {
  throw new AppError('Invalid email format', 400);
}
```

### Phone Validation

```typescript
import { validatePhone } from './middleware/inputValidation';

if (!validatePhone(phone)) {
  throw new AppError('Invalid phone number', 400);
}
```

### Student ID Validation

```typescript
import { validateStudentId } from './middleware/inputValidation';

if (!validateStudentId(studentId)) {
  throw new AppError('Invalid student ID format', 400);
}
```

## Production Deployment

### Pre-Deployment Checklist

- [ ] Generate and set strong encryption keys
- [ ] Configure HTTPS/SSL certificates
- [ ] Set `NODE_ENV=production`
- [ ] Update CORS origins to production URLs
- [ ] Enable Strict-Transport-Security header
- [ ] Set up monitoring and alerting
- [ ] Configure backup encryption
- [ ] Review and update rate limits
- [ ] Enable audit logging
- [ ] Set up intrusion detection

### Environment Variables for Production

```env
NODE_ENV=production
ENCRYPTION_KEY=<strong-production-key>
JWT_SECRET=<strong-production-secret>
JWT_REFRESH_SECRET=<strong-production-refresh-secret>
CORS_ORIGIN=https://your-production-domain.com
RATE_LIMIT_MAX_REQUESTS=100
BCRYPT_ROUNDS=12
```

## Monitoring and Logging

### Security Events Logged

- Authentication attempts (success/failure)
- File upload attempts and scan results
- Rate limit violations
- Suspicious activity detection
- API access with correlation IDs

### Log Files

Logs are stored in:
- `logs/app.log`: General application logs
- `logs/error.log`: Error logs
- `logs/security.log`: Security-related events

## Troubleshooting

### Common Issues

**Issue**: "Invalid or expired access token"
**Solution**: Token may have expired (15 min). Use refresh token to get new access token.

**Issue**: "File type not allowed"
**Solution**: Check that file MIME type is in the allowed list. Verify file is not corrupted.

**Issue**: "Rate limit exceeded"
**Solution**: Wait for the rate limit window to reset. In development, limits are more lenient.

**Issue**: "Encryption key not set"
**Solution**: Run `npm run generate-keys` and add the key to `.env` file.

## Security Best Practices

1. **Never commit `.env` file** to version control
2. **Rotate encryption keys** periodically
3. **Keep dependencies updated** with `npm audit fix`
4. **Use HTTPS** in production
5. **Enable all security headers**
6. **Monitor logs** for suspicious activity
7. **Regular security audits**
8. **Backup encryption keys** securely
9. **Use strong passwords** for all accounts
10. **Implement 2FA** for admin accounts (future enhancement)

## Support

For security-related questions or to report vulnerabilities:
- Email: security@vnitgriefance.com
- Do not create public issues for security vulnerabilities

## Updates

This security setup is regularly reviewed and updated. Check the [SECURITY.md](./SECURITY.md) file for the latest security implementations.

Last Updated: November 8, 2025
