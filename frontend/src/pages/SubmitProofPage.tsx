import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Upload, X, CheckCircle, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import { workerService } from '../services/workerService';
import { complaintService } from '../services/complaintService';
import { useNotifications } from '../contexts/NotificationContext';
import LoadingSpinner from '../components/LoadingSpinner';

const SubmitProofPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showNotification } = useNotifications();
  const [description, setDescription] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const { data: task, isLoading } = useQuery({
    queryKey: ['task', id],
    queryFn: () => complaintService.getComplaintById(id!),
    enabled: !!id,
  });

  const submitProofMutation = useMutation({
    mutationFn: async () => {
      if (!id) throw new Error('Task ID is required');
      if (selectedFiles.length === 0) throw new Error('At least one image is required');
      if (description.trim().length < 10) throw new Error('Description must be at least 10 characters');

      setIsUploading(true);
      
      // Upload images first
      const imageUrls = await workerService.uploadProofImages(selectedFiles, setUploadProgress);
      
      // Submit proof of work
      return workerService.submitProofOfWork(id, {
        images: imageUrls,
        description: description.trim(),
      });
    },
    onSuccess: () => {
      showNotification('Proof of work submitted successfully', 'success');
      navigate('/worker/dashboard');
    },
    onError: (error: Error) => {
      showNotification(error.message || 'Failed to submit proof of work', 'error');
      setIsUploading(false);
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    if (files.length + selectedFiles.length > 10) {
      showNotification('Maximum 10 images allowed', 'error');
      return;
    }

    // Validate file types and sizes
    const validFiles = files.filter(file => {
      if (!file.type.startsWith('image/')) {
        showNotification(`${file.name} is not an image file`, 'error');
        return false;
      }
      if (file.size > 10 * 1024 * 1024) {
        showNotification(`${file.name} is too large (max 10MB)`, 'error');
        return false;
      }
      return true;
    });

    if (validFiles.length > 0) {
      setSelectedFiles(prev => [...prev, ...validFiles]);
      
      // Create preview URLs
      validFiles.forEach(file => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrls(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitProofMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto w-12 h-12 text-red-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Task not found</h3>
        <p className="text-gray-600 mb-4">The requested task could not be found.</p>
        <button onClick={() => navigate('/worker/dashboard')} className="btn-primary">
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (task.status !== 'in_progress') {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="mx-auto w-12 h-12 text-yellow-500 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Task not in progress</h3>
        <p className="text-gray-600 mb-4">
          You can only submit proof for tasks that are in progress.
        </p>
        <button onClick={() => navigate('/worker/dashboard')} className="btn-primary">
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Submit Proof of Work</h1>
        <p className="text-gray-600 mt-1">
          Upload images and provide a description of the completed work
        </p>
      </div>

      {/* Task Info */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Task Details</h2>
        <div className="space-y-2">
          <div>
            <span className="text-sm font-medium text-gray-600">Title:</span>
            <p className="text-gray-900">{task.title}</p>
          </div>
          <div>
            <span className="text-sm font-medium text-gray-600">Description:</span>
            <p className="text-gray-900">{task.description}</p>
          </div>
          <div>
            <span className="text-sm font-medium text-gray-600">Location:</span>
            <p className="text-gray-900">
              Block {task.location.block}, Floor {task.location.floor}
              {task.location.room && `, Room ${task.location.room}`}
            </p>
          </div>
        </div>
      </div>

      {/* Proof Submission Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Proof of Work</h2>
          
          {/* Image Upload */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Images <span className="text-red-500">*</span>
              </label>
              <p className="text-sm text-gray-600 mb-3">
                Upload before and after photos of the completed work (max 10 images, 10MB each)
              </p>
              
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
                <input
                  type="file"
                  id="file-upload"
                  multiple
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  disabled={isUploading}
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer flex flex-col items-center"
                >
                  <Upload className="w-12 h-12 text-gray-400 mb-3" />
                  <span className="text-sm font-medium text-gray-700">
                    Click to upload images
                  </span>
                  <span className="text-xs text-gray-500 mt-1">
                    PNG, JPG, GIF up to 10MB
                  </span>
                </label>
              </div>
            </div>

            {/* Image Previews */}
            {previewUrls.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {previewUrls.map((url, index) => (
                  <div key={index} className="relative group">
                    <img
                      src={url}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(index)}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      disabled={isUploading}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="mt-6">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Work Description <span className="text-red-500">*</span>
            </label>
            <p className="text-sm text-gray-600 mb-3">
              Describe the work you performed and any relevant details (minimum 10 characters)
            </p>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Describe the work performed, materials used, and any issues encountered..."
              disabled={isUploading}
              required
            />
            <p className="text-sm text-gray-500 mt-1">
              {description.length} characters
            </p>
          </div>

          {/* Upload Progress */}
          {isUploading && uploadProgress > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Uploading images...</span>
                <span className="text-gray-900 font-medium">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate('/worker/dashboard')}
            className="btn-secondary"
            disabled={isUploading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary flex items-center space-x-2"
            disabled={
              isUploading ||
              selectedFiles.length === 0 ||
              description.trim().length < 10
            }
          >
            <CheckCircle className="w-4 h-4" />
            <span>{isUploading ? 'Submitting...' : 'Submit Proof'}</span>
          </button>
        </div>
      </form>

      {/* Guidelines */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-blue-900 mb-2 flex items-center">
          <ImageIcon className="w-4 h-4 mr-2" />
          Submission Guidelines
        </h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Upload clear before and after photos of the completed work</li>
          <li>Ensure images show the problem area and the resolution</li>
          <li>Provide a detailed description of the work performed</li>
          <li>Include any materials or tools used in the repair</li>
          <li>Mention any follow-up actions required</li>
        </ul>
      </div>
    </div>
  );
};

export default SubmitProofPage;
