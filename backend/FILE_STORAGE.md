# File Storage and Management System

## Overview

The file storage and management system provides secure file upload, processing, and lifecycle management for the VNIT Hostel Grievance System. It handles complaint attachments and proof of work images with comprehensive security measures, image optimization, and automated cleanup policies.

## Features

### 1. Secure File Upload
- **File Type Validation**: Validates file types using both MIME type and magic number checking
- **Size Limits**: 
  - Complaint attachments: 5MB per file, max 5 files
  - Proof of work images: 10MB per file, max 10 files
- **Path Traversal Protection**: Sanitizes filenames and validates file paths
- **Content Validation**: Verifies file content matches declared MIME type

### 2. Image Processing
- **Automatic Optimization**: Compresses and optimizes images using Sharp
- **Format Conversion**: Converts images to JPEG for consistency
- **Resolution Limiting**: Resizes large images to max 1920x1080
- **Thumbnail Generation**: Creates 200x200 thumbnails for proof of work images
- **Quality Control**: Applies 85% quality for optimal size/quality balance

### 3. File Access Control
- **Role-Based Access**: Different permissions for residents, workers, and admins
- **Path Validation**: Ensures files are only accessed from authorized directories
- **Secure Deletion**: Validates paths before deletion and removes associated thumbnails

### 4. Storage Management
- **Storage Statistics**: Track storage usage by category
- **File Metadata**: Retrieve detailed file information including dimensions
- **Cleanup Utilities**: Manual and automated file cleanup tools

### 5. Retention Policies
- **Automated Cleanup**: Scheduled cleanup of old files (30+ days)
- **Retention Enforcement**: Periodic enforcement of 90-day retention policy
- **Configurable Periods**: Adjustable retention periods for different use cases

## API Endpoints

### File Upload Endpoints

#### Upload Complaint Attachments
```
POST /api/v1/complaints/upload/attachments
Authorization: Bearer <token>
Content-Type: multipart/form-data

Body:
- attachments: File[] (max 5 files, 5MB each)

Response:
{
  "success": true,
  "data": {
    "files": [
      {
        "filename": "image_1234567890_abc123.jpg",
        "originalName": "complaint_photo.jpg",
        "path": "uploads/complaints/image_1234567890_abc123_processed.jpg",
        "size": 245678,
        "mimetype": "image/jpeg",
        "url": "/uploads/complaints/image_1234567890_abc123_processed.jpg"
      }
    ]
  },
  "message": "Files uploaded and processed successfully"
}
```

#### Upload Proof of Work Images
```
POST /api/v1/complaints/upload/proof
Authorization: Bearer <token>
Content-Type: multipart/form-data

Body:
- images: File[] (max 10 files, 10MB each)

Response:
{
  "success": true,
  "data": {
    "files": [
      {
        "filename": "proof_1234567890_abc123.jpg",
        "originalName": "repair_photo.jpg",
        "path": "uploads/proof-of-work/proof_1234567890_abc123_processed.jpg",
        "size": 345678,
        "mimetype": "image/jpeg",
        "url": "/uploads/proof-of-work/proof_1234567890_abc123_processed.jpg"
      }
    ]
  },
  "message": "Proof images uploaded and processed successfully"
}
```

### File Management Endpoints (Admin Only)

#### Get File Metadata
```
GET /api/v1/files/:filename/metadata?type=complaint
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": {
    "metadata": {
      "exists": true,
      "size": 245678,
      "created": "2024-11-08T10:30:00.000Z",
      "modified": "2024-11-08T10:30:00.000Z",
      "isImage": true,
      "dimensions": {
        "width": 1920,
        "height": 1080
      }
    }
  }
}
```

#### Get Storage Statistics
```
GET /api/v1/files/storage/stats
Authorization: Bearer <admin-token>

Response:
{
  "success": true,
  "data": {
    "stats": {
      "complaintAttachments": {
        "size": 12345678,
        "sizeFormatted": "11.77 MB"
      },
      "proofOfWork": {
        "size": 23456789,
        "sizeFormatted": "22.37 MB"
      },
      "total": {
        "size": 35802467,
        "sizeFormatted": "34.14 MB"
      }
    }
  }
}
```

#### Cleanup Old Files
```
POST /api/v1/files/cleanup
Authorization: Bearer <admin-token>
Content-Type: application/json

Body:
{
  "maxAge": 30  // days (optional, default: 30)
}

Response:
{
  "success": true,
  "message": "Old files cleaned up successfully"
}
```

#### Enforce Retention Policy
```
POST /api/v1/files/retention
Authorization: Bearer <admin-token>
Content-Type: application/json

Body:
{
  "retentionDays": 90  // optional, default: 90
}

Response:
{
  "success": true,
  "data": {
    "deletedCount": 45,
    "freedSpace": 12345678
  },
  "message": "Retention policy enforced: 45 files deleted"
}
```

#### Delete Specific File
```
DELETE /api/v1/files/:filename
Authorization: Bearer <admin-token>
Content-Type: application/json

Body:
{
  "type": "complaint"  // or "proof"
}

Response:
{
  "success": true,
  "message": "File deleted successfully"
}
```

## File Processing Pipeline

### Complaint Attachments
1. **Upload**: File received via multipart/form-data
2. **Validation**: Check file type, size, and content
3. **Processing**:
   - Images: Optimize and convert to JPEG
   - PDFs: Store as-is
4. **Storage**: Save to `uploads/complaints/`
5. **Response**: Return file metadata and URL

### Proof of Work Images
1. **Upload**: Images received via multipart/form-data
2. **Validation**: Check file type, size, and content
3. **Processing**:
   - Optimize and convert to JPEG
   - Generate 200x200 thumbnail
4. **Storage**: Save to `uploads/proof-of-work/`
5. **Response**: Return file metadata and URL

## Security Measures

### Input Validation
- MIME type checking
- Magic number verification
- File size limits
- Filename sanitization
- Path traversal prevention

### Access Control
- Authentication required for all endpoints
- Role-based authorization
- File path validation
- Secure file deletion

### Content Security
- File content validation
- Image format standardization
- Malicious file detection (basic)
- Secure file naming

## Automated Maintenance

### File Cleanup Scheduler
The system runs automated cleanup tasks:

1. **Daily Cleanup** (every 24 hours)
   - Deletes files older than 30 days
   - Runs at server startup + 1 minute, then every 24 hours

2. **Weekly Retention** (every 7 days)
   - Enforces 90-day retention policy
   - Removes files older than retention period
   - Logs deleted files and freed space

### Manual Maintenance
Administrators can trigger cleanup manually:
- On-demand file cleanup
- Custom retention periods
- Storage statistics review
- Individual file deletion

## Storage Structure

```
uploads/
├── complaints/
│   ├── image_1234567890_abc123_processed.jpg
│   ├── document_1234567891_def456.pdf
│   └── ...
└── proof-of-work/
    ├── proof_1234567892_ghi789_processed.jpg
    ├── proof_1234567892_ghi789_thumb.jpg
    └── ...
```

## Configuration

Environment variables for file storage:

```env
# File Storage Configuration
UPLOAD_DIR=uploads
MAX_FILE_SIZE=10485760  # 10MB in bytes
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/gif,application/pdf
```

## Best Practices

### For Developers
1. Always validate file paths before operations
2. Use the provided file service methods
3. Handle file processing errors gracefully
4. Clean up files when complaints are deleted
5. Monitor storage usage regularly

### For Administrators
1. Review storage statistics monthly
2. Adjust retention policies based on requirements
3. Monitor automated cleanup logs
4. Backup important files before cleanup
5. Test file access controls regularly

## Error Handling

Common error codes:
- `NO_FILES_UPLOADED`: No files in upload request
- `INVALID_FILE_TYPE`: File type not allowed
- `FILE_TOO_LARGE`: File exceeds size limit
- `INVALID_FILE_PATH`: Path traversal attempt
- `FILE_NOT_FOUND`: Requested file doesn't exist
- `ACCESS_DENIED`: Insufficient permissions
- `PROCESSING_FAILED`: Image processing error

## Performance Considerations

1. **Image Processing**: CPU-intensive, consider queue for high volume
2. **Storage Limits**: Monitor disk space usage
3. **Cleanup Timing**: Schedule during low-traffic periods
4. **Thumbnail Generation**: Async processing recommended
5. **File Validation**: Balance security vs. performance

## Future Enhancements

Potential improvements:
- AWS S3 integration for cloud storage
- CDN integration for faster delivery
- Advanced malware scanning
- Video file support
- Batch file operations
- File compression for archives
- Duplicate file detection
- File versioning system
