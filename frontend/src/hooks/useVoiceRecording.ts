import { useState, useRef, useCallback } from 'react';
import type { VoiceRecordingState } from '../../../shared/src/types/voice.js';

export interface VoiceRecordingOptions {
  maxDurationMs?: number;
  onRecordingComplete?: (audioBlob: Blob) => void;
  onError?: (error: string) => void;
}

export interface VoiceRecordingHook {
  state: VoiceRecordingState;
  isRecording: boolean;
  duration: number;
  audioBlob: Blob | null;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  resetRecording: () => void;
  error: string | null;
}

export const useVoiceRecording = (options: VoiceRecordingOptions = {}): VoiceRecordingHook => {
  const {
    maxDurationMs = 300000, // 5 minutes default
    onRecordingComplete,
    onError,
  } = options;

  const [state, setState] = useState<VoiceRecordingState>('idle');
  const [duration, setDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  const isRecording = state === 'recording';

  const updateDuration = useCallback(() => {
    if (startTimeRef.current) {
      const elapsed = Date.now() - startTimeRef.current;
      setDuration(elapsed);

      // Auto-stop if max duration reached
      if (elapsed >= maxDurationMs) {
        stopRecording();
      }
    }
  }, [maxDurationMs]);

  const startRecording = useCallback(async () => {
    try {
      setState('processing');
      setError(null);
      setAudioBlob(null);
      chunksRef.current = [];

      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000, // Optimal for speech recognition
        },
      });

      streamRef.current = stream;

      // Create MediaRecorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus', // Good compression and quality
      });

      mediaRecorderRef.current = mediaRecorder;

      // Handle data available
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      // Handle recording stop
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setState('completed');

        if (onRecordingComplete) {
          onRecordingComplete(blob);
        }

        // Clean up stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
      };

      // Handle errors
      mediaRecorder.onerror = (event) => {
        const errorMessage = `Recording error: ${event.error?.message || 'Unknown error'}`;
        setError(errorMessage);
        setState('error');
        if (onError) {
          onError(errorMessage);
        }
      };

      // Start recording
      mediaRecorder.start(1000); // Collect data every second
      setState('recording');
      startTimeRef.current = Date.now();
      setDuration(0);

      // Start duration timer
      timerRef.current = setInterval(updateDuration, 100);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to start recording';
      setError(errorMessage);
      setState('error');
      if (onError) {
        onError(errorMessage);
      }
    }
  }, [maxDurationMs, onRecordingComplete, onError, updateDuration]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    startTimeRef.current = 0;
  }, []);

  const resetRecording = useCallback(() => {
    stopRecording();
    setState('idle');
    setDuration(0);
    setAudioBlob(null);
    setError(null);
    chunksRef.current = [];
  }, [stopRecording]);

  return {
    state,
    isRecording,
    duration,
    audioBlob,
    startRecording,
    stopRecording,
    resetRecording,
    error,
  };
};