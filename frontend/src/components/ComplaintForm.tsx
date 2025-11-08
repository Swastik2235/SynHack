import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Upload, X, AlertCircle, Send } from 'lucide-react';
import type { ComplaintCategory, ComplaintPriority, CreateComplaint } from '../../../shared/src';
import { complaintService } from '../services/complaintService';
import LoadingSpinner from './LoadingSpinner';
import FileUpload from './FileUpload';

const complaintSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000, 'Description must be less than 1000 characters'),
  category: z.enum(['electrical', 'plumbing', 'maintenance', 'cleaning', 'emergency']),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  location: z.object({
    block: z.string().min(1, 'Block is required'),
    floor: z.coerce.number().int().positive('Floor must be a positive number'),
    room: z.string().optional(),
    area: z.string().optional(),
  }),
});

type ComplaintFormData = z.infer<typeof complaintSchema>;

interface ComplaintFormProps {
  onSuccess?: (complaint: any) => void;
  onCancel?: () => void;
}

const ComplaintForm: React.FC<ComplaintFormProps> = ({ onSuccess, onCancel }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<{ [key: string]: number }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    reset,
  } = useForm<ComplaintFormData>({
    resolver: zodResolver(complaintSchema),
    defaultValues: {
      priority: 'medium',
      category: 'maintenance',
    },
  });

  const selectedCategory = watch('category');

  const categoryOptions = [
    { value: 'electrical', label: 'Electrical Issues' },
    { value: 'plumbing', label: 'Plumbing Issues' },
    { value: 'maintenance', label: 'General Maintenance' },
    { value: 'cleaning', label: 'Cleaning Issues' },
    { value: 'emergency', label: 'Emergency' },
  ];

  const priorityOptions = [
    { value: 'low', label: 'Low Priority' },
    { value: 'medium', label: 'Medium Priority' },
    { value: 'high', label: 'High Priority' },
    { value: 'critical', label: 'Critical' },
  ];

  const handleFileSelect = (files: File[]) => {
    setAttachments(prev => [...prev, ...files]);
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: ComplaintFormData) => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Create the complaint first
      const complaintData: CreateComplaint = {
        ...data,
        attachments: [], // Will be updated after file uploads
        userId: '', // Will be set by the backend
        voiceTranscript: undefined,
      };

      const complaint = await complaintService.createComplaint(complaintData);

      // Upload attachments if any
      if (attachments.length > 0) {
        const uploadPromises = attachments.map(async (file, index) => {
          const fileKey = `file-${index}`;
          try {
            const url = await complaintService.uploadAttachment(
              complaint.id,
              file,
              (progress) => {
                setUploadProgress(prev => ({ ...prev, [fileKey]: progress }));
              }
            );
            return url;
          } catch (error) {
            console.error(`Failed to upload ${file.name}:`, error);
            return null;
          }
        });

        await Promise.all(uploadPromises);
      }

      // Reset form and notify success
      reset();
      setAttachments([]);
      setUploadProgress({});
      
      if (onSuccess) {
        onSuccess(complaint);
      }
    } catch (error: any) {
      setSubmitError(
        error.response?.data?.error?.message || 
        'Failed to submit complaint. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">File a New Complaint</h2>
        <p className="text-gray-600">
          Provide detailed information about your issue to help us resolve it quickly.
        </p>
      </div>

      {submitError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm text-red-800">{submitError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
            Complaint Title *
          </label>
          <input
            {...register('title')}
            type="text"
            id="title"
            placeholder="Brief description of the issue"
            className="input-field"
            disabled={isSubmitting}
          />
          {errors.title && (
            <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>
          )}
        </div>

        {/* Category and Priority */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
              Category *
            </label>
            <select
              {...register('category')}
              id="category"
              className="input-field"
              disabled={isSubmitting}
            >
              {categoryOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
              Priority *
            </label>
            <select
              {...register('priority')}
              id="priority"
              className="input-field"
              disabled={isSubmitting}
            >
              {priorityOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.priority && (
              <p className="mt-1 text-sm text-red-600">{errors.priority.message}</p>
            )}
          </div>
        </div>

        {/* Location */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-3">Location Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="location.block" className="block text-sm font-medium text-gray-700 mb-2">
                Hostel Block *
              </label>
              <input
                {...register('location.block')}
                type="text"
                id="location.block"
                placeholder="e.g., A, B, C"
                className="input-field"
                disabled={isSubmitting}
              />
              {errors.location?.block && (
                <p className="mt-1 text-sm text-red-600">{errors.location.block.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="location.floor" className="block text-sm font-medium text-gray-700 mb-2">
                Floor *
              </label>
              <input
                {...register('location.floor')}
                type="number"
                id="location.floor"
                placeholder="Floor number"
                min="1"
                className="input-field"
                disabled={isSubmitting}
              />
              {errors.location?.floor && (
                <p className="mt-1 text-sm text-red-600">{errors.location.floor.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="location.room" className="block text-sm font-medium text-gray-700 mb-2">
                Room Number
              </label>
              <input
                {...register('location.room')}
                type="text"
                id="location.room"
                placeholder="Room number (optional)"
                className="input-field"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="location.area" className="block text-sm font-medium text-gray-700 mb-2">
              Specific Area
            </label>
            <input
              {...register('location.area')}
              type="text"
              id="location.area"
              placeholder="e.g., Common room, Bathroom, Corridor (optional)"
              className="input-field"
              disabled={isSubmitting}
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
            Detailed Description *
          </label>
          <textarea
            {...register('description')}
            id="description"
            rows={4}
            placeholder="Provide a detailed description of the issue, including when it started and any relevant details..."
            className="input-field resize-none"
            disabled={isSubmitting}
          />
          {errors.description && (
            <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
          )}
        </div>

        {/* File Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Attachments (Optional)
          </label>
          <FileUpload
            onFilesSelect={handleFileSelect}
            maxFiles={5}
            maxSize={5 * 1024 * 1024} // 5MB
            acceptedTypes={['image/jpeg', 'image/png', 'image/gif']}
            disabled={isSubmitting}
          />
          
          {/* Attachment List */}
          {attachments.length > 0 && (
            <div className="mt-4 space-y-2">
              {attachments.map((file, index) => {
                const fileKey = `file-${index}`;
                const progress = uploadProgress[fileKey];
                
                return (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
                        <Upload className="w-4 h-4 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{file.name}</p>
                        <p className="text-xs text-gray-600">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      {progress !== undefined && (
                        <div className="w-20 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      )}
                      
                      <button
                        type="button"
                        onClick={() => removeAttachment(index)}
                        className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                        disabled={isSubmitting}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Emergency Notice */}
        {selectedCategory === 'emergency' && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-red-800">
                <p className="font-medium mb-1">Emergency Complaint</p>
                <p>
                  This complaint will be marked as high priority and relevant authorities will be notified immediately. 
                  For life-threatening emergencies, please also contact emergency services directly.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="flex items-center justify-end space-x-4 pt-6 border-t border-gray-200">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
          )}
          
          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <LoadingSpinner size="small" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Submit Complaint</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ComplaintForm;