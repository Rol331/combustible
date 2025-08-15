import React, { useState, useCallback } from 'react';
import { PaperClipIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useImageCompression } from '../../hooks/useImageCompression';
import { toast } from 'react-hot-toast';

interface ImageUploadWithCompressionProps {
  onImagesUploaded: (files: File[]) => void;
  onImagesRemoved: (index: number) => void;
  uploadedImages: File[];
  maxImages?: number;
  maxFileSize?: number;
  quality?: number;
  maxWidth?: number;
  maxHeight?: number;
  accept?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  showError?: boolean;
}

export const ImageUploadWithCompression: React.FC<ImageUploadWithCompressionProps> = ({
  onImagesUploaded,
  onImagesRemoved,
  uploadedImages,
  maxImages = 10,
  maxFileSize = 50 * 1024 * 1024, // 50MB
  quality = 0.8,
  maxWidth = 1920,
  maxHeight = 1080,
  accept = 'image/*',
  className = '',
  disabled = false,
  required = false,
  error,
  showError = false
}) => {
  const [isCompressing, setIsCompressing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const { handleImageCompression, formatFileSize } = useImageCompression({
    maxWidth,
    maxHeight,
    quality
  });

  const validateFile = useCallback((file: File): boolean => {
    if (file.size > maxFileSize) {
      toast.error(`El archivo ${file.name} excede el tamaño máximo de ${formatFileSize(maxFileSize)}`);
      return false;
    }

    if (!file.type.startsWith('image/')) {
      toast.error(`El archivo ${file.name} no es una imagen válida`);
      return false;
    }

    return true;
  }, [maxFileSize, formatFileSize]);

  const processAndCompressImages = useCallback(async (files: File[]) => {
    const validFiles = files.filter(validateFile);
    
    if (validFiles.length === 0) return;

    if (uploadedImages.length + validFiles.length > maxImages) {
      toast.error(`Puedes subir máximo ${maxImages} imágenes`);
      return;
    }

    setIsCompressing(true);

    try {
      const compressedFiles = await Promise.all(
        validFiles.map(async (file) => {
          try {
            const result = await handleImageCompression(file);
            console.log(`Imagen comprimida: ${file.name}`, {
              original: formatFileSize(result.originalSize),
              compressed: formatFileSize(result.compressedSize),
              reduction: `${result.compressionRatio.toFixed(1)}%`
            });
            return result.compressedFile;
          } catch (error) {
            console.error(`Error al comprimir ${file.name}:`, error);
            toast.error(`Error al comprimir ${file.name}`);
            return null;
          }
        })
      );

      const successfulCompressions = compressedFiles.filter(file => file !== null) as File[];
      
      if (successfulCompressions.length > 0) {
        onImagesUploaded(successfulCompressions);
        toast.success(`${successfulCompressions.length} imagen(es) comprimida(s) y subida(s) exitosamente`);
      }
    } catch (error) {
      console.error('Error al procesar las imágenes:', error);
      toast.error('Error al procesar las imágenes');
    } finally {
      setIsCompressing(false);
    }
  }, [validateFile, uploadedImages.length, maxImages, handleImageCompression, formatFileSize, onImagesUploaded]);

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      processAndCompressImages(files);
    }
    // Limpiar el input
    event.target.value = '';
  }, [processAndCompressImages]);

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

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      processAndCompressImages(files);
    }
  }, [processAndCompressImages]);

  const handleRemoveImage = useCallback((index: number) => {
    onImagesRemoved(index);
  }, [onImagesRemoved]);

  const handleClick = useCallback(() => {
    if (!disabled && !isCompressing) {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept;
      input.multiple = true;
      input.onchange = (e) => {
        const target = e.target as HTMLInputElement;
        if (target.files) {
          processAndCompressImages(Array.from(target.files));
        }
      };
      input.click();
    }
  }, [disabled, isCompressing, accept, processAndCompressImages]);

  return (
    <div className={`image-upload-with-compression ${className}`}>
      {/* Área de subida */}
      <div
        className={`
          relative border-2 border-dashed rounded-lg p-6 text-center transition-colors
          ${dragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
          ${disabled || isCompressing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          ${showError && error ? 'border-red-300 bg-red-50' : ''}
        `}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          type="file"
          accept={accept}
          multiple
          onChange={handleFileSelect}
          className="hidden"
          disabled={disabled || isCompressing}
        />

        <div className="text-gray-600">
          {isCompressing ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              <span>Comprimiendo imágenes...</span>
            </div>
          ) : (
            <>
              <PaperClipIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-sm font-medium">
                {dragActive ? 'Suelta las imágenes aquí' : 'Haz clic o arrastra imágenes aquí'}
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Se comprimirán automáticamente al {quality * 100}% de calidad
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Máximo {maxImages} imágenes, {formatFileSize(maxFileSize)} por archivo
              </p>
              {required && (
                <p className="mt-1 text-xs text-red-500 font-medium">
                  * Campo obligatorio
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mensaje de error */}
      {showError && error && (
        <p className="mt-2 text-sm text-red-600">{error}</p>
      )}

      {/* Lista de imágenes subidas */}
      {uploadedImages.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Imágenes subidas ({uploadedImages.length}/{maxImages})
          </h4>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {uploadedImages.map((file, index) => (
              <div key={index} className="relative group">
                <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`Imagen ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveImage(index)}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Eliminar imagen"
                >
                  <XMarkIcon className="h-3 w-3" />
                </button>
                <div className="mt-1 text-xs text-gray-500 truncate">
                  {file.name}
                </div>
                <div className="text-xs text-gray-400">
                  {formatFileSize(file.size)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageUploadWithCompression;
