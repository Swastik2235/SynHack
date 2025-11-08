import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Square, Play, Pause, RotateCcw, AlertTriangle } from 'lucide-react';
import { useVoiceRecording } from '../hooks/useVoiceRecording';
import type { VoiceRecordingState } from '../../../shared/src/types/voice.js';

export interface VoiceRecorderProps {
  onRecordingComplete: (audioBlob: Blob) => void;
  onError?: (error: string) => void;
  maxDurationMs?: number;
  isEmergency?: boolean;
  disabled?: boolean;
  className?: string;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  onRecordingComplete,
  onError,
  maxDurationMs = 300000, // 5 minutes
  isEmergency = false,
  disabled = false,
  className = '',
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  const {
    state,
    isRecording,
    duration,
    audioBlob,
    startRecording,
    stopRecording,
    resetRecording,
    error,
  } = useVoiceRecording({
    maxDurationMs,
    onRecordingComplete,
    onError,
  });

  // Create audio URL when blob is available
  useEffect(() => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      setAudioUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setAudioUrl(null);
    }
  }, [audioBlob]);

  // Format duration for display
  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // Get max duration in seconds for display
  const maxDurationSeconds = Math.floor(maxDurationMs / 1000);
  const maxDurationFormatted = formatDuration(maxDurationMs);

  // Handle audio playback
  const togglePlayback = () => {
    if (!audioRef.current || !audioUrl) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  // Handle audio events
  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  const handleAudioError = () => {
    setIsPlaying(false);
    if (onError) {
      onError('Failed to play audio recording');
    }
  };

  // Get button styles based on state and emergency mode
  const getButtonStyles = (variant: 'primary' | 'secondary' | 'danger' = 'primary') => {
    const baseStyles = 'inline-flex items-center justify-center px-4 py-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
    
    if (variant === 'danger' || isEmergency) {
      return `${baseStyles} bg-red-600 hover:bg-red-700 text-white focus:ring-red-500`;
    }
    
    if (variant === 'secondary') {
      return `${baseStyles} bg-gray-200 hover:bg-gray-300 text-gray-900 focus:ring-gray-500`;
    }
    
    return `${baseStyles} bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500`;
  };

  const renderRecordingControls = () => {
    if (state === 'idle') {
      return (
        <button
          onClick={startRecording}
          disabled={disabled}
          className={getButtonStyles(isEmergency ? 'danger' : 'primary')}
        >
          <Mic className="w-5 h-5 mr-2" />
          {isEmergency ? 'Emergency Voice Report' : 'Start Recording'}
        </button>
      );
    }

    if (state === 'recording') {
      return (
        <div className="flex items-center space-x-4">
          <button
            onClick={stopRecording}
            className={getButtonStyles('danger')}
          >
            <Square className="w-5 h-5 mr-2" />
            Stop Recording
          </button>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-mono">
              {formatDuration(duration)} / {maxDurationFormatted}
            </span>
          </div>
        </div>
      );
    }

    if (state === 'processing') {
      return (
        <div className="flex items-center space-x-2">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
          <span className="text-sm text-gray-600">Processing...</span>
        </div>
      );
    }

    if (state === 'completed' && audioBlob) {
      return (
        <div className="space-y-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={togglePlayback}
              className={getButtonStyles('secondary')}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 mr-2" />
              ) : (
                <Play className="w-5 h-5 mr-2" />
              )}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              onClick={resetRecording}
              className={getButtonStyles('secondary')}
            >
              <RotateCcw className="w-5 h-5 mr-2" />
              Record Again
            </button>
            <span className="text-sm text-gray-600">
              Duration: {formatDuration(duration)}
            </span>
          </div>
          {audioUrl && (
            <audio
              ref={audioRef}
              src={audioUrl}
              onEnded={handleAudioEnded}
              onError={handleAudioError}
              className="hidden"
            />
          )}
        </div>
      );
    }

    if (state === 'error') {
      return (
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-red-600">
            <AlertTriangle className="w-5 h-5" />
            <span className="text-sm">Recording failed</span>
          </div>
          <button
            onClick={resetRecording}
            className={getButtonStyles('secondary')}
          >
            <RotateCcw className="w-5 h-5 mr-2" />
            Try Again
          </button>
        </div>
      );
    }

    return null;
  };

  return (
    <div className={`voice-recorder ${className}`}>
      {isEmergency && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2 text-red-800">
            <AlertTriangle className="w-5 h-5" />
            <span className="font-medium">Emergency Voice Report</span>
          </div>
          <p className="text-sm text-red-700 mt-1">
            This will be processed as an emergency complaint with immediate priority.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {renderRecordingControls()}

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2 text-red-800">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Error</span>
            </div>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        )}

        <div className="text-xs text-gray-500">
          <p>Maximum recording duration: {maxDurationFormatted}</p>
          <p>Supported formats: WebM, MP3, WAV</p>
          {isEmergency && (
            <p className="text-red-600 font-medium">
              Emergency recordings are automatically prioritized
            </p>
          )}
        </div>
      </div>
    </div>
  );
};