import { Router } from 'express';
import multer from 'multer';
import voiceController, { validateVoiceComplaint } from '../controllers/voiceController.js';
import { authenticateToken } from '../middleware/auth.js';
import { rateLimitMiddleware } from '../middleware/rateLimit.js';

const router = Router();

// Configure multer for audio file uploads
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    // Check if file is audio
    const allowedMimeTypes = [
      'audio/wav',
      'audio/mp3',
      'audio/mpeg',
      'audio/ogg',
      'audio/webm',
      'audio/m4a',
      'audio/x-m4a',
    ];

    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported audio format: ${file.mimetype}`));
    }
  },
});

// Error handler for multer
const handleMulterError = (error: any, req: any, res: any, next: any) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'FILE_TOO_LARGE',
          message: 'Audio file size exceeds 10MB limit',
        },
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'TOO_MANY_FILES',
          message: 'Only one audio file is allowed',
        },
      });
    }
  }

  if (error.message.includes('Unsupported audio format')) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'UNSUPPORTED_FORMAT',
        message: error.message,
      },
    });
  }

  next(error);
};

/**
 * @route POST /api/voice/complaint
 * @desc Process voice complaint submission
 * @access Private (Residents only)
 */
router.post(
  '/complaint',
  authenticateToken,
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 10 }), // 10 requests per 15 minutes
  audioUpload.single('audio'),
  handleMulterError,
  validateVoiceComplaint,
  voiceController.processVoiceComplaint
);

/**
 * @route POST /api/voice/emergency
 * @desc Process emergency voice complaint with immediate escalation
 * @access Private (Residents only)
 */
router.post(
  '/emergency',
  authenticateToken,
  rateLimitMiddleware({ windowMs: 5 * 60 * 1000, max: 5 }), // 5 requests per 5 minutes for emergency
  audioUpload.single('audio'),
  handleMulterError,
  validateVoiceComplaint,
  voiceController.processEmergencyVoiceComplaint
);

/**
 * @route POST /api/voice/validate
 * @desc Validate audio file before processing
 * @access Private
 */
router.post(
  '/validate',
  authenticateToken,
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 20 }), // 20 requests per 15 minutes
  audioUpload.single('audio'),
  handleMulterError,
  voiceController.validateAudioFile
);

/**
 * @route GET /api/voice/config
 * @desc Get voice processing configuration and supported formats
 * @access Private
 */
router.get(
  '/config',
  authenticateToken,
  voiceController.getVoiceConfig
);

/**
 * @route POST /api/voice/test
 * @desc Test speech-to-text functionality without creating complaint
 * @access Private
 */
router.post(
  '/test',
  authenticateToken,
  rateLimitMiddleware({ windowMs: 15 * 60 * 1000, max: 15 }), // 15 requests per 15 minutes
  audioUpload.single('audio'),
  handleMulterError,
  voiceController.testSpeechToText
);

export default router;