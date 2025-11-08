# Voice Processing and Speech-to-Text Functionality

This document describes the voice processing and speech-to-text functionality implemented for the VNIT Hostel Grievance Management System.

## Overview

The voice processing system allows residents to file complaints using voice input, with automatic speech-to-text conversion, emergency detection, and priority escalation.

## Features

### 1. Speech-to-Text Conversion
- **Service**: Google Cloud Speech-to-Text API
- **Supported Languages**: English (en-US), Hindi (hi-IN)
- **Audio Formats**: WebM, MP3, WAV, OGG, M4A
- **Maximum Duration**: 5 minutes (300 seconds)
- **Maximum File Size**: 10MB

### 2. Emergency Detection
- **Automatic Keyword Detection**: Scans transcripts for emergency keywords
- **Emergency Keywords**: fire, explosion, gas leak, medical emergency, danger, accident
- **Immediate Escalation**: Emergency complaints trigger instant notifications
- **Priority Queue**: Emergency complaints get highest priority

### 3. Automatic Categorization
- **Electrical**: light, electricity, power, switch, socket, fan, short circuit
- **Plumbing**: water, tap, pipe, leak, drainage, toilet, bathroom, shower
- **Cleaning**: clean, dirty, garbage, trash, sweep, mop, hygiene
- **Emergency**: fire, emergency, urgent, help, danger, accident, medical
- **Default**: maintenance (for unmatched content)

### 4. Audio Processing
- **Format Conversion**: Automatic conversion to WAV format for optimal recognition
- **Audio Enhancement**: Noise reduction, echo cancellation, auto gain control
- **Validation**: File size, duration, and format validation before processing
- **Temporary Storage**: Secure temporary file handling with automatic cleanup

## API Endpoints

### POST /api/v1/voice/complaint
Submit a regular voice complaint.

**Request:**
- `audio`: Audio file (multipart/form-data)
- `location`: JSON string with block, floor, room, area
- `isEmergency`: Boolean (optional)

**Response:**
```json
{
  "success": true,
  "data": {
    "complaintId": "uuid",
    "transcript": "transcribed text",
    "confidence": 0.95,
    "isEmergency": false
  }
}
```

### POST /api/v1/voice/emergency
Submit an emergency voice complaint with immediate escalation.

**Request:** Same as regular complaint
**Response:** Same as regular complaint with `isEmergency: true`

### POST /api/v1/voice/validate
Validate audio file before processing.

**Request:**
- `audio`: Audio file (multipart/form-data)

**Response:**
```json
{
  "success": true,
  "data": {
    "isValid": true,
    "duration": 45.2,
    "format": "webm",
    "size": 1024000
  }
}
```

### GET /api/v1/voice/config
Get voice processing configuration.

**Response:**
```json
{
  "success": true,
  "data": {
    "supportedFormats": ["audio/webm", "audio/mp3", "audio/wav"],
    "maxFileSizeMB": 10,
    "maxDurationSeconds": 300,
    "features": {
      "speechToText": true,
      "emergencyDetection": true,
      "automaticCategorization": true,
      "multiLanguageSupport": ["en-US", "hi-IN"]
    }
  }
}
```

### POST /api/v1/voice/test
Test speech-to-text functionality without creating a complaint.

**Request:**
- `audio`: Audio file (multipart/form-data)

**Response:**
```json
{
  "success": true,
  "data": {
    "transcript": "transcribed text",
    "confidence": 0.95,
    "audioInfo": {
      "duration": 45.2,
      "format": "webm",
      "size": 1024000
    }
  }
}
```

## Frontend Components

### VoiceRecorder
Core voice recording component with:
- Real-time recording controls
- Duration display and limits
- Audio playback functionality
- Error handling and validation
- Emergency mode support

### VoiceComplaintForm
Complete form for voice complaint submission:
- Location input fields
- Voice recorder integration
- Form validation
- Submission handling
- Success/error feedback

### EmergencyVoiceButton
Dedicated emergency button component:
- Prominent emergency styling
- Modal-based complaint form
- Immediate priority escalation
- Warning messages and instructions

### useVoiceRecording Hook
React hook for voice recording functionality:
- MediaRecorder API integration
- Recording state management
- Duration tracking and limits
- Error handling
- Browser compatibility checks

## Configuration

### Environment Variables

```bash
# Google Cloud Speech-to-Text
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_KEY_FILE=path/to/service-account-key.json
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account-key.json

# Voice Processing Settings
VOICE_MAX_FILE_SIZE_MB=10
VOICE_MAX_DURATION_SECONDS=300
VOICE_TEMP_DIR=temp/audio
```

### Google Cloud Setup

1. Create a Google Cloud Project
2. Enable the Speech-to-Text API
3. Create a service account with Speech-to-Text permissions
4. Download the service account key JSON file
5. Set the environment variables to point to your project and key file

## Security Considerations

### Rate Limiting
- Regular voice complaints: 10 requests per 15 minutes
- Emergency complaints: 5 requests per 5 minutes
- Audio validation: 20 requests per 15 minutes
- Speech-to-text testing: 15 requests per 15 minutes

### File Security
- File type validation (audio formats only)
- File size limits (10MB maximum)
- Duration limits (5 minutes maximum)
- Temporary file cleanup
- Secure file handling with automatic deletion

### Privacy
- Audio files are not permanently stored
- Temporary files are automatically cleaned up
- Only transcribed text is saved with complaints
- Google Cloud Speech-to-Text privacy policies apply

## Error Handling

### Common Errors
- `MISSING_AUDIO_FILE`: No audio file provided
- `INVALID_AUDIO_FILE`: File validation failed
- `SPEECH_TO_TEXT_ERROR`: Speech recognition failed
- `VOICE_PROCESSING_FAILED`: General processing error
- `RATE_LIMIT_EXCEEDED`: Too many requests

### Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": {
      "transcript": "partial transcript if available",
      "confidence": 0.3
    }
  }
}
```

## Browser Compatibility

### Required Features
- MediaDevices API (navigator.mediaDevices)
- getUserMedia API (microphone access)
- MediaRecorder API (audio recording)
- Blob and FormData support

### Supported Browsers
- Chrome 47+
- Firefox 29+
- Safari 14+
- Edge 79+

### Fallback Handling
- Browser compatibility detection
- Graceful degradation for unsupported browsers
- Clear error messages for missing features
- Alternative complaint submission methods

## Testing

### Manual Testing
1. Test voice recording in different browsers
2. Verify emergency detection with keyword phrases
3. Test file size and duration limits
4. Verify automatic categorization
5. Test microphone permission handling

### Integration Testing
- API endpoint testing with real audio files
- Speech-to-text accuracy testing
- Emergency escalation workflow testing
- Error handling and validation testing

## Monitoring and Logging

### Metrics to Monitor
- Speech-to-text conversion success rate
- Average confidence scores
- Emergency detection accuracy
- Processing time and performance
- Error rates by type

### Logging
- All voice processing attempts
- Speech-to-text results and confidence
- Emergency detection results
- File validation results
- Error occurrences with context

## Future Enhancements

### Potential Improvements
- Offline speech recognition capability
- Real-time speech-to-text streaming
- Voice authentication and verification
- Multi-language automatic detection
- Advanced noise reduction and audio enhancement
- Voice sentiment analysis for priority scoring