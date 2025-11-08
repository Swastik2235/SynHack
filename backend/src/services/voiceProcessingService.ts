import { SpeechClient } from '@google-cloud/speech';
import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import complaintService from './complaintService.js';
import emergencyDetectionService from './emergencyDetectionService.js';
import escalationService from './escalationService.js';

export interface VoiceProcessingResult {
  success: boolean;
  transcript?: string;
  confidence?: number;
  error?: string;
  complaintId?: string;
  isEmergency?: boolean;
}

export interface VoiceComplaintData {
  userId: string;
  audioFile: Buffer;
  fileName: string;
  mimeType: string;
  location: {
    block: string;
    floor: number;
    room?: string;
    area?: string;
  };
  isEmergencyButton?: boolean;
}

export interface AudioValidationResult {
  isValid: boolean;
  error?: string;
  duration?: number;
  format?: string;
  size?: number;
}

class VoiceProcessingService {
  private speechClient: SpeechClient;
  private readonly maxFileSizeMB = 10;
  private readonly maxDurationSeconds = 300; // 5 minutes
  private readonly supportedFormats = ['audio/wav', 'audio/mp3', 'audio/ogg', 'audio/webm', 'audio/m4a'];
  private readonly tempDir = path.join(process.cwd(), 'temp', 'audio');

  constructor() {
    // Initialize Google Cloud Speech client
    this.speechClient = new SpeechClient({
      // Credentials will be loaded from environment variables or service account file
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
      keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
    });

    // Ensure temp directory exists
    this.ensureTempDirectory();
  }

  /**
   * Ensure temporary directory exists for audio processing
   */
  private async ensureTempDirectory(): Promise<void> {
    try {
      await fs.mkdir(this.tempDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create temp directory:', error);
    }
  }

  /**
   * Validate audio file before processing
   */
  async validateAudioFile(buffer: Buffer, mimeType: string, fileName: string): Promise<AudioValidationResult> {
    try {
      // Check file size
      const fileSizeBytes = buffer.length;
      const fileSizeMB = fileSizeBytes / (1024 * 1024);
      
      if (fileSizeMB > this.maxFileSizeMB) {
        return {
          isValid: false,
          error: `File size ${fileSizeMB.toFixed(2)}MB exceeds maximum allowed size of ${this.maxFileSizeMB}MB`,
          size: fileSizeBytes,
        };
      }

      // Check MIME type
      if (!this.supportedFormats.includes(mimeType)) {
        return {
          isValid: false,
          error: `Unsupported audio format: ${mimeType}. Supported formats: ${this.supportedFormats.join(', ')}`,
        };
      }

      // Save temporary file for duration check
      const tempFilePath = path.join(this.tempDir, `temp_${uuidv4()}_${fileName}`);
      await fs.writeFile(tempFilePath, buffer);

      try {
        // Get audio metadata using ffmpeg
        const metadata = await this.getAudioMetadata(tempFilePath);
        
        if (metadata.duration && metadata.duration > this.maxDurationSeconds) {
          return {
            isValid: false,
            error: `Audio duration ${metadata.duration}s exceeds maximum allowed duration of ${this.maxDurationSeconds}s`,
            duration: metadata.duration || undefined,
            format: metadata.format || undefined,
            size: fileSizeBytes,
          };
        }

        return {
          isValid: true,
          duration: metadata.duration || undefined,
          format: metadata.format || undefined,
          size: fileSizeBytes,
        };
      } finally {
        // Clean up temporary file
        await fs.unlink(tempFilePath).catch(() => {});
      }
    } catch (error) {
      return {
        isValid: false,
        error: `Audio validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Get audio metadata using ffmpeg
   */
  private async getAudioMetadata(filePath: string): Promise<{ duration?: number; format?: string }> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          reject(err);
          return;
        }

        const audioStream = metadata.streams.find(stream => stream.codec_type === 'audio');
        resolve({
          duration: metadata.format.duration || undefined,
          format: audioStream?.codec_name || undefined,
        });
      });
    });
  }

  /**
   * Convert audio to format suitable for Google Speech-to-Text
   */
  private async convertAudioForSpeech(inputBuffer: Buffer, fileName: string): Promise<Buffer> {
    const inputPath = path.join(this.tempDir, `input_${uuidv4()}_${fileName}`);
    const outputPath = path.join(this.tempDir, `output_${uuidv4()}.wav`);

    try {
      // Write input file
      await fs.writeFile(inputPath, inputBuffer);

      // Convert to WAV format with specific settings for Speech-to-Text
      await new Promise<void>((resolve, reject) => {
        ffmpeg(inputPath)
          .audioCodec('pcm_s16le')
          .audioChannels(1)
          .audioFrequency(16000)
          .format('wav')
          .output(outputPath)
          .on('end', () => resolve())
          .on('error', (err) => reject(err))
          .run();
      });

      // Read converted file
      const convertedBuffer = await fs.readFile(outputPath);
      return convertedBuffer;
    } finally {
      // Clean up temporary files
      await Promise.all([
        fs.unlink(inputPath).catch(() => {}),
        fs.unlink(outputPath).catch(() => {}),
      ]);
    }
  }

  /**
   * Convert speech to text using Google Cloud Speech-to-Text
   */
  async speechToText(audioBuffer: Buffer, fileName: string): Promise<{ transcript: string; confidence: number }> {
    try {
      // Convert audio to suitable format
      const convertedAudio = await this.convertAudioForSpeech(audioBuffer, fileName);

      // Configure speech recognition request
      const request = {
        audio: {
          content: convertedAudio.toString('base64'),
        },
        config: {
          encoding: 'LINEAR16' as const,
          sampleRateHertz: 16000,
          languageCode: 'en-US',
          alternativeLanguageCodes: ['hi-IN'], // Support for Hindi as well
          enableAutomaticPunctuation: true,
          enableWordTimeOffsets: false,
          model: 'latest_long', // Use latest model for better accuracy
          useEnhanced: true,
        },
      };

      // Perform speech recognition
      const [response] = await this.speechClient.recognize(request);
      
      if (!response.results || response.results.length === 0) {
        throw new Error('No speech detected in audio file');
      }

      // Get the best alternative
      const result = response.results[0];
      const alternative = result.alternatives?.[0];

      if (!alternative || !alternative.transcript) {
        throw new Error('Failed to transcribe speech');
      }

      return {
        transcript: alternative.transcript.trim(),
        confidence: alternative.confidence || 0,
      };
    } catch (error) {
      throw new Error(`Speech-to-text conversion failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Process voice complaint and create complaint automatically
   */
  async processVoiceComplaint(data: VoiceComplaintData): Promise<VoiceProcessingResult> {
    try {
      // Validate audio file
      const validation = await this.validateAudioFile(data.audioFile, data.mimeType, data.fileName);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error || 'Validation failed',
        };
      }

      // Convert speech to text
      const speechResult = await this.speechToText(data.audioFile, data.fileName);
      
      if (speechResult.confidence < 0.5) {
        return {
          success: false,
          error: 'Speech recognition confidence too low. Please try recording again with clearer audio.',
          transcript: speechResult.transcript,
          confidence: speechResult.confidence,
        };
      }

      // Generate title from transcript (first 50 characters or first sentence)
      const title = this.generateTitleFromTranscript(speechResult.transcript);
      
      // Determine category based on transcript content
      const category = this.categorizeFromTranscript(speechResult.transcript);
      
      // Create complaint data
      const complaintData = {
        userId: data.userId,
        title,
        description: speechResult.transcript,
        category,
        location: data.location,
        voiceTranscript: speechResult.transcript,
        isEmergency: data.isEmergencyButton || false,
      };

      // Create the complaint
      const complaint = await complaintService.createComplaint(complaintData);

      // Check for emergency keywords in transcript
      const emergencyResult = await emergencyDetectionService.processComplaintForEmergency(complaint.id);
      
      // If emergency detected or emergency button was used, trigger escalation
      if (emergencyResult.isEmergency || data.isEmergencyButton) {
        await escalationService.processImmediateEscalation(complaint.id);
      }

      return {
        success: true,
        transcript: speechResult.transcript,
        confidence: speechResult.confidence,
        complaintId: complaint.id,
        isEmergency: !!(emergencyResult.isEmergency || data.isEmergencyButton),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred during voice processing',
      };
    }
  }

  /**
   * Generate a title from transcript
   */
  private generateTitleFromTranscript(transcript: string): string {
    // Remove extra whitespace and normalize
    const normalized = transcript.trim().replace(/\s+/g, ' ');
    
    // Try to get first sentence
    const firstSentence = normalized.split(/[.!?]/)[0];
    if (firstSentence && firstSentence.length <= 50) {
      return firstSentence.trim();
    }
    
    // If first sentence is too long, take first 50 characters
    if (normalized.length <= 50) {
      return normalized;
    }
    
    // Truncate at word boundary
    const truncated = normalized.substring(0, 47);
    const lastSpace = truncated.lastIndexOf(' ');
    return lastSpace > 20 ? truncated.substring(0, lastSpace) + '...' : truncated + '...';
  }

  /**
   * Categorize complaint based on transcript content
   */
  private categorizeFromTranscript(transcript: string): 'electrical' | 'plumbing' | 'maintenance' | 'cleaning' | 'emergency' {
    const lowerTranscript = transcript.toLowerCase();
    
    // Emergency keywords
    const emergencyKeywords = ['fire', 'emergency', 'urgent', 'help', 'danger', 'accident', 'medical', 'gas leak', 'explosion'];
    if (emergencyKeywords.some(keyword => lowerTranscript.includes(keyword))) {
      return 'emergency';
    }
    
    // Electrical keywords
    const electricalKeywords = ['light', 'electricity', 'power', 'switch', 'socket', 'fan', 'electrical', 'short circuit', 'voltage'];
    if (electricalKeywords.some(keyword => lowerTranscript.includes(keyword))) {
      return 'electrical';
    }
    
    // Plumbing keywords
    const plumbingKeywords = ['water', 'tap', 'pipe', 'leak', 'drainage', 'toilet', 'bathroom', 'shower', 'plumbing'];
    if (plumbingKeywords.some(keyword => lowerTranscript.includes(keyword))) {
      return 'plumbing';
    }
    
    // Cleaning keywords
    const cleaningKeywords = ['clean', 'dirty', 'garbage', 'trash', 'sweep', 'mop', 'hygiene', 'sanitation'];
    if (cleaningKeywords.some(keyword => lowerTranscript.includes(keyword))) {
      return 'cleaning';
    }
    
    // Default to maintenance
    return 'maintenance';
  }

  /**
   * Process emergency voice complaint with immediate escalation
   */
  async processEmergencyVoiceComplaint(data: VoiceComplaintData): Promise<VoiceProcessingResult> {
    // Mark as emergency button usage
    const emergencyData = {
      ...data,
      isEmergencyButton: true,
    };

    const result = await this.processVoiceComplaint(emergencyData);
    
    if (result.success && result.complaintId) {
      // Ensure immediate escalation for emergency button usage
      await escalationService.processImmediateEscalation(result.complaintId);
      result.isEmergency = true;
    }

    return result;
  }

  /**
   * Get supported audio formats
   */
  getSupportedFormats(): string[] {
    return [...this.supportedFormats];
  }

  /**
   * Get maximum file size in MB
   */
  getMaxFileSizeMB(): number {
    return this.maxFileSizeMB;
  }

  /**
   * Get maximum duration in seconds
   */
  getMaxDurationSeconds(): number {
    return this.maxDurationSeconds;
  }
}

export default new VoiceProcessingService();