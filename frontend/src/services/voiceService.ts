import axios from 'axios';
import type {
  VoiceComplaintRequest,
  VoiceComplaintResponse,
  VoiceConfig,
  AudioValidationResult,
  SpeechToTextResult,
} from '../../../shared/src/types/voice.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api/v1';

class VoiceService {
  private getAuthHeaders() {
    const token = localStorage.getItem('authToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  /**
   * Submit a voice complaint
   */
  async submitVoiceComplaint(
    data: VoiceComplaintRequest,
    audioBlob: Blob,
    isEmergency: boolean = false
  ): Promise<VoiceComplaintResponse> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'voice-complaint.webm');
    formData.append('location', JSON.stringify(data.location));
    formData.append('isEmergency', isEmergency.toString());

    const endpoint = isEmergency ? '/voice/emergency' : '/voice/complaint';

    const response = await axios.post(`${API_BASE_URL}${endpoint}`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  }

  /**
   * Submit an emergency voice complaint
   */
  async submitEmergencyVoiceComplaint(
    data: VoiceComplaintRequest,
    audioBlob: Blob
  ): Promise<VoiceComplaintResponse> {
    return this.submitVoiceComplaint(data, audioBlob, true);
  }

  /**
   * Validate an audio file before processing
   */
  async validateAudioFile(audioBlob: Blob): Promise<AudioValidationResult> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'audio-validation.webm');

    const response = await axios.post(`${API_BASE_URL}/voice/validate`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data.data;
  }

  /**
   * Get voice processing configuration
   */
  async getVoiceConfig(): Promise<VoiceConfig> {
    const response = await axios.get(`${API_BASE_URL}/voice/config`, {
      headers: this.getAuthHeaders(),
    });

    return response.data.data;
  }

  /**
   * Test speech-to-text functionality
   */
  async testSpeechToText(audioBlob: Blob): Promise<SpeechToTextResult> {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'speech-test.webm');

    const response = await axios.post(`${API_BASE_URL}/voice/test`, formData, {
      headers: {
        ...this.getAuthHeaders(),
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data.data;
  }

  /**
   * Check if browser supports voice recording
   */
  isBrowserSupported(): boolean {
    return !!(
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia &&
      window.MediaRecorder
    );
  }

  /**
   * Get browser capabilities for voice recording
   */
  getBrowserCapabilities(): {
    hasMediaDevices: boolean;
    hasGetUserMedia: boolean;
    hasMediaRecorder: boolean;
    supportedMimeTypes: string[];
  } {
    const supportedMimeTypes: string[] = [];
    const testMimeTypes = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/wav',
      'audio/ogg;codecs=opus',
    ];

    testMimeTypes.forEach(mimeType => {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(mimeType)) {
        supportedMimeTypes.push(mimeType);
      }
    });

    return {
      hasMediaDevices: !!navigator.mediaDevices,
      hasGetUserMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      hasMediaRecorder: !!window.MediaRecorder,
      supportedMimeTypes,
    };
  }

  /**
   * Request microphone permission
   */
  async requestMicrophonePermission(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Stop the stream immediately as we just wanted to check permission
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
      console.error('Microphone permission denied:', error);
      return false;
    }
  }

  /**
   * Check microphone permission status
   */
  async checkMicrophonePermission(): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
    if (!navigator.permissions) {
      return 'unknown';
    }

    try {
      const permission = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      return permission.state;
    } catch (error) {
      return 'unknown';
    }
  }
}

export default new VoiceService();