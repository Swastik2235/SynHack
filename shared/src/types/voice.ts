import { z } from 'zod';

export const VoiceProcessingResultSchema = z.object({
  success: z.boolean(),
  transcript: z.string().optional(),
  confidence: z.number().min(0).max(1).optional(),
  error: z.string().optional(),
  complaintId: z.string().uuid().optional(),
  isEmergency: z.boolean().optional(),
});

export type VoiceProcessingResult = z.infer<typeof VoiceProcessingResultSchema>;

export const AudioValidationResultSchema = z.object({
  isValid: z.boolean(),
  error: z.string().optional(),
  duration: z.number().positive().optional(),
  format: z.string().optional(),
  size: z.number().positive().optional(),
});

export type AudioValidationResult = z.infer<typeof AudioValidationResultSchema>;

export const VoiceComplaintRequestSchema = z.object({
  location: z.object({
    block: z.string().min(1),
    floor: z.number().int().positive(),
    room: z.string().optional(),
    area: z.string().optional(),
  }),
  isEmergency: z.boolean().optional(),
});

export type VoiceComplaintRequest = z.infer<typeof VoiceComplaintRequestSchema>;

export const VoiceConfigSchema = z.object({
  supportedFormats: z.array(z.string()),
  maxFileSizeMB: z.number().positive(),
  maxDurationSeconds: z.number().positive(),
  features: z.object({
    speechToText: z.boolean(),
    emergencyDetection: z.boolean(),
    automaticCategorization: z.boolean(),
    multiLanguageSupport: z.array(z.string()),
  }),
});

export type VoiceConfig = z.infer<typeof VoiceConfigSchema>;

export const SpeechToTextResultSchema = z.object({
  transcript: z.string(),
  confidence: z.number().min(0).max(1),
});

export type SpeechToTextResult = z.infer<typeof SpeechToTextResultSchema>;

// Voice recording states for frontend
export const VoiceRecordingState = z.enum([
  'idle',
  'recording',
  'processing',
  'completed',
  'error'
]);

export type VoiceRecordingState = z.infer<typeof VoiceRecordingState>;

// Voice complaint response from API
export const VoiceComplaintResponseSchema = z.object({
  success: z.boolean(),
  data: z.object({
    complaintId: z.string().uuid(),
    transcript: z.string(),
    confidence: z.number().min(0).max(1),
    isEmergency: z.boolean(),
  }).optional(),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.any().optional(),
  }).optional(),
  message: z.string().optional(),
});

export type VoiceComplaintResponse = z.infer<typeof VoiceComplaintResponseSchema>;