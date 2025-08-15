import React, { useRef, useState, useCallback } from 'react';

interface ImageCompressorProps {
  onImageCompressed: (compressedFile: File, originalFile: File) => void;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  accept?: string;
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
}

interface CompressedImageData {
  file: File;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
}

export const ImageCompressor: React.FC<ImageCompressorProps> = ({
  onImageCompressed,
  maxWidth = 1920,
  maxHeight = 1080,
  quality = 0.8, // 80% de calidad
  accept = 'image/*',
  className = '',
  children,
  disabled = false
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionInfo, setCompressionInfo] = useState<CompressedImageData | null>(null);

  const compressImage = useCallback((file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        // Calcular nuevas dimensiones manteniendo la proporción
        let { width, height } = img;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }

        // Configurar canvas
        canvas.width = width;
        canvas.height = height;

        // Dibujar imagen redimensionada
        ctx?.drawImage(img, 0, 0, width, height);

        // Convertir a blob con compresión
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const compressedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              reject(new Error('Error al comprimir la imagen'));
            }
          },
          file.type,
          quality
        );
      };

      img.onerror = () => reject(new Error('Error al cargar la imagen'));
      img.src = URL.createObjectURL(file);
    });
  }, [maxWidth, maxHeight, quality]);

  const handleFileSelect = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Verificar que sea una imagen
    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona un archivo de imagen válido');
      return;
    }

    setIsCompressing(true);
    setCompressionInfo(null);

    try {
      const originalSize = file.size;
      const compressedFile = await compressImage(file);
      const compressedSize = compressedFile.size;
      const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100;

      setCompressionInfo({
        file: compressedFile,
        originalSize,
        compressedSize,
        compressionRatio
      });

      onImageCompressed(compressedFile, file);
    } catch (error) {
      console.error('Error al comprimir la imagen:', error);
      alert('Error al comprimir la imagen. Inténtalo de nuevo.');
    } finally {
      setIsCompressing(false);
    }

    // Limpiar el input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [compressImage, onImageCompressed]);

  const handleClick = useCallback(() => {
    if (!disabled) {
      fileInputRef.current?.click();
    }
  }, [disabled]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className={`image-compressor ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileSelect}
        style={{ display: 'none' }}
        disabled={disabled || isCompressing}
      />
      
      <div 
        onClick={handleClick}
        className={`cursor-pointer ${disabled || isCompressing ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {children || (
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
            <div className="text-gray-600">
              {isCompressing ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  <span>Comprimiendo imagen...</span>
                </div>
              ) : (
                <>
                  <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                    <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <p className="mt-2 text-sm">Haz clic para seleccionar una imagen</p>
                  <p className="mt-1 text-xs text-gray-500">Se comprimirá automáticamente al 80% de calidad</p>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {compressionInfo && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="text-sm text-green-800">
            <div className="flex justify-between">
              <span>Tamaño original:</span>
              <span>{formatFileSize(compressionInfo.originalSize)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tamaño comprimido:</span>
              <span>{formatFileSize(compressionInfo.compressedSize)}</span>
            </div>
            <div className="flex justify-between font-medium">
              <span>Reducción:</span>
              <span className="text-green-600">{compressionInfo.compressionRatio.toFixed(1)}%</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageCompressor;
