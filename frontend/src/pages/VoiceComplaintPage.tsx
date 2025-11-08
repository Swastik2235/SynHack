import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, AlertTriangle, CheckCircle, Info, ArrowLeft } from 'lucide-react';
import { VoiceComplaintForm } from '../components/VoiceComplaintForm';
import { EmergencyVoiceButton } from '../components/EmergencyVoiceButton';
import type { VoiceComplaintRequest, VoiceConfig } from '../../../shared/src/types/voice.js';
import voiceService from '../services/voiceService';

const VoiceComplaintPage: React.FC = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [voiceConfig, setVoiceConfig] = useState<VoiceConfig | null>(null);
  const [browserSupport, setBrowserSupport] = useState<{
    isSupported: boolean;
    capabilities: any;
    permissionStatus: string;
  } | null>(null);
  const [submitResult, setSubmitResult] = useState<{
    success: boolean;
    complaintId?: string;
    message?: string;
  } | null>(null);

  useEffect(() => {
    checkBrowserSupport();
    loadVoiceConfig();
  }, []);

  const checkBrowserSupport = async () => {
    const isSupported = voiceService.isBrowserSupported();
    const capabilities = voiceService.getBrowserCapabilities();
    const permissionStatus = await voiceService.checkMicrophonePermission();

    setBrowserSupport({
      isSupported,
      capabilities,
      permissionStatus,
    });

    // Request microphone permission if not granted
    if (permissionStatus === 'prompt') {
      await voiceService.requestMicrophonePermission();
    }
  };

  const loadVoiceConfig = async () => {
    try {
      const config = await voiceService.getVoiceConfig();
      setVoiceConfig(config);
    } catch (error) {
      console.error('Failed to load voice config:', error);
    }
  };

  const handleSubmitVoiceComplaint = async (data: VoiceComplaintRequest, audioBlob: Blob) => {
    setIsSubmitting(true);
    setSubmitResult(null);

    try {
      const response = await voiceService.submitVoiceComplaint(data, audioBlob, false);
      
      if (response.success && response.data?.complaintId) {
        setSubmitResult({
          success: true,
          complaintId: response.data.complaintId,
          message: 'Voice complaint submitted successfully',
        });
      } else {
        throw new Error(response.error?.message || 'Failed to submit voice complaint');
      }
    } catch (error) {
      setSubmitResult({
        success: false,
        message: error instanceof Error ? error.message : 'Failed to submit voice complaint',
      });
      throw error; // Let the form handle the error display
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmergencyComplaintSubmitted = (complaintId: string) => {
    setSubmitResult({
      success: true,
      complaintId,
      message: 'Emergency voice complaint submitted successfully',
    });
  };

  const handleGoBack = () => {
    navigate(-1);
  };

  const handleViewComplaint = () => {
    if (submitResult?.complaintId) {
      navigate(`/complaints/${submitResult.complaintId}`);
    }
  };

  // Show browser compatibility warning
  if (browserSupport && !browserSupport.isSupported) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="text-center">
              <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Voice Recording Not Supported
              </h1>
              <p className="text-gray-600 mb-6">
                Your browser doesn't support voice recording functionality. Please use a modern browser 
                like Chrome, Firefox, Safari, or Edge to access voice complaint features.
              </p>
              <button
                onClick={handleGoBack}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Go Back
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={handleGoBack}
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <Mic className="w-8 h-8 mr-3 text-blue-600" />
                Voice Complaint
              </h1>
              <p className="text-gray-600 mt-2">
                Record your complaint using voice input for quick and easy submission
              </p>
            </div>
            
            {/* Emergency Button */}
            <EmergencyVoiceButton
              onComplaintSubmitted={handleEmergencyComplaintSubmitted}
              className="ml-4"
            />
          </div>
        </div>

        {/* Success Message */}
        {submitResult?.success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center space-x-3">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <div className="flex-1">
                <h3 className="font-medium text-green-900">Complaint Submitted Successfully</h3>
                <p className="text-sm text-green-700 mt-1">{submitResult.message}</p>
                {submitResult.complaintId && (
                  <p className="text-sm text-green-700">
                    Complaint ID: <span className="font-mono">{submitResult.complaintId}</span>
                  </p>
                )}
              </div>
              {submitResult.complaintId && (
                <button
                  onClick={handleViewComplaint}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                >
                  View Complaint
                </button>
              )}
            </div>
          </div>
        )}

        {/* Error Message */}
        {submitResult && !submitResult.success && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center space-x-3">
              <AlertTriangle className="w-6 h-6 text-red-600" />
              <div>
                <h3 className="font-medium text-red-900">Submission Failed</h3>
                <p className="text-sm text-red-700 mt-1">{submitResult.message}</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <VoiceComplaintForm
                onSubmit={handleSubmitVoiceComplaint}
                isSubmitting={isSubmitting}
                isEmergency={false}
              />
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Voice Features */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                <Info className="w-5 h-5 mr-2 text-blue-600" />
                Voice Features
              </h3>
              <div className="space-y-3 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>Automatic speech-to-text conversion</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>Emergency keyword detection</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>Automatic complaint categorization</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>Multi-language support</span>
                </div>
              </div>
            </div>

            {/* Technical Info */}
            {voiceConfig && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Technical Information</h3>
                <div className="space-y-2 text-sm text-gray-600">
                  <div>
                    <span className="font-medium">Max Duration:</span>{' '}
                    {Math.floor(voiceConfig.maxDurationSeconds / 60)} minutes
                  </div>
                  <div>
                    <span className="font-medium">Max File Size:</span>{' '}
                    {voiceConfig.maxFileSizeMB}MB
                  </div>
                  <div>
                    <span className="font-medium">Supported Formats:</span>
                    <div className="mt-1">
                      {voiceConfig.supportedFormats.map((format, index) => (
                        <span key={format} className="inline-block bg-gray-100 px-2 py-1 rounded text-xs mr-1 mb-1">
                          {format.split('/')[1]}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tips */}
            <div className="bg-blue-50 rounded-lg p-6">
              <h3 className="font-semibold text-blue-900 mb-4">Recording Tips</h3>
              <ul className="space-y-2 text-sm text-blue-800">
                <li>• Speak clearly and at a normal pace</li>
                <li>• Mention specific location details</li>
                <li>• Describe the problem in detail</li>
                <li>• Record in a quiet environment</li>
                <li>• Use emergency button for urgent issues</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceComplaintPage;