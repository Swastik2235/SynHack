import React, { useState } from 'react';
import { AlertTriangle, Mic, X } from 'lucide-react';
import { VoiceComplaintForm } from './VoiceComplaintForm';
import type { VoiceComplaintRequest } from '../../../shared/src/types/voice.js';
import voiceService from '../services/voiceService';

export interface EmergencyVoiceButtonProps {
  className?: string;
  onComplaintSubmitted?: (complaintId: string) => void;
}

export const EmergencyVoiceButton: React.FC<EmergencyVoiceButtonProps> = ({
  className = '',
  onComplaintSubmitted,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleEmergencyClick = () => {
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    if (!isSubmitting) {
      setIsModalOpen(false);
    }
  };

  const handleSubmitEmergencyComplaint = async (data: VoiceComplaintRequest, audioBlob: Blob) => {
    setIsSubmitting(true);
    try {
      const response = await voiceService.submitEmergencyVoiceComplaint(data, audioBlob);
      
      if (response.success && response.data?.complaintId) {
        if (onComplaintSubmitted) {
          onComplaintSubmitted(response.data.complaintId);
        }
        setIsModalOpen(false);
      } else {
        throw new Error(response.error?.message || 'Failed to submit emergency complaint');
      }
    } catch (error) {
      throw error; // Let the form handle the error display
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Emergency Button */}
      <button
        onClick={handleEmergencyClick}
        className={`emergency-voice-button ${className} relative inline-flex items-center justify-center px-6 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-full shadow-lg transition-all duration-200 transform hover:scale-105 focus:outline-none focus:ring-4 focus:ring-red-300 focus:ring-opacity-50`}
        aria-label="Emergency Voice Report"
      >
        <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-25"></div>
        <AlertTriangle className="w-6 h-6 mr-2" />
        <Mic className="w-6 h-6 mr-2" />
        <span className="text-lg">EMERGENCY</span>
      </button>

      {/* Emergency Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
            onClick={handleCloseModal}
          ></div>

          {/* Modal Content */}
          <div className="flex min-h-full items-center justify-center p-4">
            <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-red-50">
                <div className="flex items-center space-x-3">
                  <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-full">
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-red-900">Emergency Voice Report</h2>
                    <p className="text-sm text-red-700">
                      This will be processed with highest priority
                    </p>
                  </div>
                </div>
                {!isSubmitting && (
                  <button
                    onClick={handleCloseModal}
                    className="text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                )}
              </div>

              {/* Emergency Instructions */}
              <div className="p-6 bg-red-50 border-b border-red-200">
                <div className="space-y-2 text-sm text-red-800">
                  <p className="font-medium">Emergency Voice Report Instructions:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Speak clearly and describe the emergency situation</li>
                    <li>Mention your exact location (block, floor, room)</li>
                    <li>Describe what help you need immediately</li>
                    <li>This report will be sent to emergency contacts instantly</li>
                  </ul>
                </div>
              </div>

              {/* Form Content */}
              <div className="p-6">
                <VoiceComplaintForm
                  onSubmit={handleSubmitEmergencyComplaint}
                  isSubmitting={isSubmitting}
                  isEmergency={true}
                />
              </div>

              {/* Footer Warning */}
              <div className="p-4 bg-yellow-50 border-t border-yellow-200">
                <div className="flex items-start space-x-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-yellow-800">
                    <p className="font-medium">Important:</p>
                    <p>
                      Only use this for genuine emergencies. False emergency reports may result in 
                      account suspension and disciplinary action.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};