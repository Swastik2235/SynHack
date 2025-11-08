import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CheckCircle, Loader2, MapPin } from 'lucide-react';
import { VoiceRecorder } from './VoiceRecorder';
import type { VoiceComplaintRequest } from '../../../shared/src/types/voice.js';
import { VoiceComplaintRequestSchema } from '../../../shared/src/types/voice.js';

export interface VoiceComplaintFormProps {
  onSubmit: (data: VoiceComplaintRequest, audioBlob: Blob) => Promise<void>;
  isSubmitting?: boolean;
  isEmergency?: boolean;
  className?: string;
}

export interface VoiceComplaintFormData {
  location: {
    block: string;
    floor: number;
    room?: string;
    area?: string;
  };
  isEmergency?: boolean;
}

export const VoiceComplaintForm: React.FC<VoiceComplaintFormProps> = ({
  onSubmit,
  isSubmitting = false,
  isEmergency = false,
  className = '',
}) => {
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<VoiceComplaintFormData>({
    resolver: zodResolver(VoiceComplaintRequestSchema),
    defaultValues: {
      isEmergency,
    },
  });

  const watchedLocation = watch('location');

  const handleRecordingComplete = (blob: Blob) => {
    setAudioBlob(blob);
    setRecordingError(null);
  };

  const handleRecordingError = (error: string) => {
    setRecordingError(error);
    setAudioBlob(null);
  };

  const handleFormSubmit = async (data: VoiceComplaintFormData) => {
    if (!audioBlob) {
      setSubmitError('Please record your voice complaint before submitting');
      return;
    }

    try {
      setSubmitError(null);
      setSubmitSuccess(false);
      
      await onSubmit(data, audioBlob);
      
      setSubmitSuccess(true);
      setAudioBlob(null);
      reset();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Failed to submit voice complaint');
    }
  };

  const isFormValid = audioBlob && watchedLocation?.block && watchedLocation?.floor;

  return (
    <div className={`voice-complaint-form ${className}`}>
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
        {/* Emergency Notice */}
        {isEmergency && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2 text-red-800">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="font-semibold">Emergency Voice Complaint</h3>
            </div>
            <p className="text-sm text-red-700 mt-2">
              This complaint will be processed with the highest priority and immediate escalation to relevant authorities.
            </p>
          </div>
        )}

        {/* Location Information */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2 text-gray-700">
            <MapPin className="w-5 h-5" />
            <h3 className="font-medium">Location Details</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="block" className="block text-sm font-medium text-gray-700 mb-1">
                Hostel Block *
              </label>
              <input
                {...register('location.block')}
                type="text"
                id="block"
                placeholder="e.g., A, B, C"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {errors.location?.block && (
                <p className="text-sm text-red-600 mt-1">{errors.location.block.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="floor" className="block text-sm font-medium text-gray-700 mb-1">
                Floor Number *
              </label>
              <input
                {...register('location.floor', { valueAsNumber: true })}
                type="number"
                id="floor"
                min="0"
                max="20"
                placeholder="e.g., 1, 2, 3"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              {errors.location?.floor && (
                <p className="text-sm text-red-600 mt-1">{errors.location.floor.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="room" className="block text-sm font-medium text-gray-700 mb-1">
                Room Number (Optional)
              </label>
              <input
                {...register('location.room')}
                type="text"
                id="room"
                placeholder="e.g., 101, 202"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="area" className="block text-sm font-medium text-gray-700 mb-1">
                Specific Area (Optional)
              </label>
              <input
                {...register('location.area')}
                type="text"
                id="area"
                placeholder="e.g., Bathroom, Common Room"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Voice Recording Section */}
        <div className="space-y-4">
          <h3 className="font-medium text-gray-700">Voice Recording</h3>
          <div className="p-4 border border-gray-200 rounded-lg">
            <VoiceRecorder
              onRecordingComplete={handleRecordingComplete}
              onError={handleRecordingError}
              isEmergency={isEmergency}
              maxDurationMs={300000} // 5 minutes
              disabled={isSubmitting}
            />
          </div>
        </div>

        {/* Error Messages */}
        {recordingError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2 text-red-800">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Recording Error</span>
            </div>
            <p className="text-sm text-red-700 mt-1">{recordingError}</p>
          </div>
        )}

        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-2 text-red-800">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Submission Error</span>
            </div>
            <p className="text-sm text-red-700 mt-1">{submitError}</p>
          </div>
        )}

        {/* Success Message */}
        {submitSuccess && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center space-x-2 text-green-800">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Success</span>
            </div>
            <p className="text-sm text-green-700 mt-1">
              Your voice complaint has been submitted successfully and is being processed.
            </p>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!isFormValid || isSubmitting}
            className={`inline-flex items-center px-6 py-3 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
              isEmergency
                ? 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500'
                : 'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500'
            }`}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                {isEmergency ? 'Submitting Emergency...' : 'Submitting...'}
              </>
            ) : (
              <>
                {isEmergency ? 'Submit Emergency Complaint' : 'Submit Voice Complaint'}
              </>
            )}
          </button>
        </div>

        {/* Form Instructions */}
        <div className="text-xs text-gray-500 space-y-1">
          <p>• Record a clear description of your issue</p>
          <p>• Speak clearly and mention specific details</p>
          <p>• Maximum recording duration: 5 minutes</p>
          {isEmergency && (
            <p className="text-red-600 font-medium">
              • Emergency complaints receive immediate priority
            </p>
          )}
        </div>
      </form>
    </div>
  );
};