import React, { useCallback, useState } from 'react';
import { Upload, AlertCircle, X } from 'lucide-react';
import { clsx } from 'clsx';

interface FileUploadProps {
  onFilesSelect: (files: File[]) => void;
  maxFiles?: number;
  maxSize?: number; // in bytes
  acceptedTypes?: string[];
  disabled?: boolean;
  className?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
  onFilesSelect,
  maxFiles = 5,
  maxSize = 5 * 1024 * 1024, // 5MB default
  acceptedTypes = ['image/jpeg', 'image/png', 'image/gif'],
  disabled = false,
  className,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const validateFiles = (files: File[]): { validFiles: File[]; errors: string[] } => {
    const validFiles: File[] = [];
    const newErrors: string[] = [];

    files.forEach((file) => {
      // Check file type
      if (!acceptedTypes.includes(file.type)) {
        newErrors.push(`${file.name}: Invalid file type. Accepted types: ${acceptedTypes.join(', ')}`);
        return;
      }

      // Check file size
      if (file.size > maxSize) {
        newErrors.push(`${file.name}: File too large. Maximum size: ${(maxSize / 1024 / 1024).toFixed(1)}MB`);
        return;
      }

      validFiles.push(file);
    });

    // Check total file count
    if (validFiles.length > maxFiles) {
      newErrors.push(`Too many files. Maximum allowed: ${maxFiles}`);
      return { validFiles: validFiles.slice(0, maxFiles), errors: newErrors };
    }

    return { validFiles, errors: newErrors };
  };

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files) return;

    const fileArray = Array.from(files);
    const { validFiles, errors: validationErrors } = validateFiles(fileArray);

    setErrors(validationErrors);

    if (validFiles.length > 0) {
      onFilesSelect(validFiles);
    }
  }, [onFilesSelect, maxFiles, maxSize, acceptedTypes]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (disabled) return;

    const files = e.dataTransfer.files;
    handleFiles(files);
  }, [disabled, handleFiles]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;

    const files = e.target.files;
    handleFiles(files);
    
    // Reset input value to allow selecting the same file again
    e.target.value = '';
  }, [disabled, handleFiles]);

  const clearErrors = () => {
    setErrors([]);
  };

  return (
    <div className={clsx('space-y-3', className)}>
      <div
        className={clsx(
          'relative border-2 border-dashed rounded-lg p-6 text-center transition-colors',
          dragActive && !disabled
            ? 'border-blue-400 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          multiple
          accept={acceptedTypes.join(',')}
          onChange={handleInputChange}
          disabled={disabled}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
        />

        <div className="space-y-2">
          <Upload className={clsx(
            'mx-auto w-8 h-8',
            dragActive && !disabled ? 'text-blue-500' : 'text-gray-400'
          )} />
          
          <div>
            <p className="text-sm font-medium text-gray-900">
              {dragActive && !disabled
                ? 'Drop files here'
                : 'Click to upload or drag and drop'
              }
            </p>
            <p className="text-xs text-gray-600 mt-1">
              {acceptedTypes.includes('image/jpeg') && 'Images only: '}
              {acceptedTypes.map(type => type.split('/')[1].toUpperCase()).join(', ')} 
              {' '}up to {(maxSize / 1024 / 1024).toFixed(1)}MB each
            </p>
            <p className="text-xs text-gray-600">
              Maximum {maxFiles} files
            </p>
          </div>
        </div>
      </div>

      {/* Error Messages */}
      {errors.length > 0 && (
        <div className="space-y-2">
          {errors.map((error, index) => (
            <div key={index} className="flex items-start space-x-2 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-800 flex-1">{error}</p>
              <button
                onClick={clearErrors}
                className="text-red-400 hover:text-red-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FileUpload;