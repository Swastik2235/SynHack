import { Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import voiceProcessingService from '../services/voiceProcessingService.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export interface VoiceComplaintRequest extends AuthenticatedRequest {
  file?: Express.Multer.File;
  body: {
    location: string; // JSON string
    isEmergency?: string; // "true" or "false"
  };
}

/**
 * Validation rules for voice complaint submission
 */
export const validateVoiceComplaint = [
  body('location')
    .isJSON()
    .withMessage('Location must be a valid JSON object')
    .custom((value) => {
      try {
        const location = JSON.parse(value);
        if (!location.block || typeof location.block !== 'string') {
          throw new Error('Location must include block');
        }
        if (!location.floor || typeof location.floor !== 'number') {
          throw new Error('Location must include floor number');
        }
        return true;
      } catch (error) {
        throw new Error('Invalid location format');
      }
    }),
  body('isEmergency')
    .optional()
    .isBoolean()
    .withMessage('isEmergency must be a boolean value'),
];

class VoiceController {
  /**
   * Process voice complaint submission
   */
  async processVoiceComplaint(req: VoiceComplaintRequest, res: Response): Promise<void> {
    try {
      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: errors.array(),
          },
        });
        return;
      }

      // Check if user is authenticated
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required',
          },
        });
        return;
      }

      // Check if audio file is provided
      if (!req.file) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_AUDIO_FILE',
            message: 'Audio file is required',
          },
        });
        return;
      }

      // Parse location data
      const location = JSON.parse(req.body.location);
      const isEmergency = req.body.isEmergency === 'true';

      // Prepare voice complaint data
      const voiceData = {
        userId: req.user.id,
        audioFile: req.file.buffer,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        location,
        isEmergencyButton: isEmergency,
      };

      // Process the voice complaint
      const result = isEmergency
        ? await voiceProcessingService.processEmergencyVoiceComplaint(voiceData)
        : await voiceProcessingService.processVoiceComplaint(voiceData);

      if (result.success) {
        res.status(201).json({
          success: true,
          data: {
            complaintId: result.complaintId,
            transcript: result.transcript,
            confidence: result.confidence,
            isEmergency: result.isEmergency,
          },
          message: isEmergency
            ? 'Emergency voice complaint processed successfully'
            : 'Voice complaint processed successfully',
        });
      } else {
        res.status(400).json({
          success: false,
          error: {
            code: 'VOICE_PROCESSING_FAILED',
            message: result.error || 'Failed to process voice complaint',
            details: {
              transcript: result.transcript,
              confidence: result.confidence,
            },
          },
        });
      }
    } catch (error) {
      console.error('Voice complaint processing error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while processing voice complaint',
        },
      });
    }
  }

  /**
   * Process emergency voice complaint with immediate escalation
   */
  async processEmergencyVoiceComplaint(req: VoiceComplaintRequest, res: Response): Promise<void> {
    // Set emergency flag and delegate to main processing method
    req.body.isEmergency = 'true';
    await this.processVoiceComplaint(req, res);
  }

  /**
   * Validate audio file before processing
   */
  async validateAudioFile(req: VoiceComplaintRequest, res: Response): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_AUDIO_FILE',
            message: 'Audio file is required for validation',
          },
        });
        return;
      }

      const validation = await voiceProcessingService.validateAudioFile(
        req.file.buffer,
        req.file.mimetype,
        req.file.originalname
      );

      if (validation.isValid) {
        res.json({
          success: true,
          data: {
            isValid: true,
            duration: validation.duration,
            format: validation.format,
            size: validation.size,
          },
          message: 'Audio file is valid for processing',
        });
      } else {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_AUDIO_FILE',
            message: validation.error,
            details: {
              duration: validation.duration,
              format: validation.format,
              size: validation.size,
            },
          },
        });
      }
    } catch (error) {
      console.error('Audio validation error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Failed to validate audio file',
        },
      });
    }
  }

  /**
   * Get voice processing configuration and supported formats
   */
  async getVoiceConfig(req: Request, res: Response): Promise<void> {
    try {
      res.json({
        success: true,
        data: {
          supportedFormats: voiceProcessingService.getSupportedFormats(),
          maxFileSizeMB: voiceProcessingService.getMaxFileSizeMB(),
          maxDurationSeconds: voiceProcessingService.getMaxDurationSeconds(),
          features: {
            speechToText: true,
            emergencyDetection: true,
            automaticCategorization: true,
            multiLanguageSupport: ['en-US', 'hi-IN'],
          },
        },
        message: 'Voice processing configuration retrieved successfully',
      });
    } catch (error) {
      console.error('Voice config error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'CONFIG_ERROR',
          message: 'Failed to retrieve voice processing configuration',
        },
      });
    }
  }

  /**
   * Test speech-to-text functionality
   */
  async testSpeechToText(req: VoiceComplaintRequest, res: Response): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({
          success: false,
          error: {
            code: 'MISSING_AUDIO_FILE',
            message: 'Audio file is required for speech-to-text test',
          },
        });
        return;
      }

      // Validate audio file first
      const validation = await voiceProcessingService.validateAudioFile(
        req.file.buffer,
        req.file.mimetype,
        req.file.originalname
      );

      if (!validation.isValid) {
        res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_AUDIO_FILE',
            message: validation.error,
          },
        });
        return;
      }

      // Perform speech-to-text conversion
      const speechResult = await voiceProcessingService.speechToText(
        req.file.buffer,
        req.file.originalname
      );

      res.json({
        success: true,
        data: {
          transcript: speechResult.transcript,
          confidence: speechResult.confidence,
          audioInfo: {
            duration: validation.duration,
            format: validation.format,
            size: validation.size,
          },
        },
        message: 'Speech-to-text conversion completed successfully',
      });
    } catch (error) {
      console.error('Speech-to-text test error:', error);
      res.status(500).json({
        success: false,
        error: {
          code: 'SPEECH_TO_TEXT_ERROR',
          message: error instanceof Error ? error.message : 'Speech-to-text conversion failed',
        },
      });
    }
  }
}

export default new VoiceController();