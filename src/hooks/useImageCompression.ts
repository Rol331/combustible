import { useState, useCallback } from 'react';

interface CompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

interface CompressionResult {
  compressedFile: File;
  originalFile: File;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
}

export const useImageCompression = (options: CompressionOptions = {}) => {
  const {
    maxWidth = 1920,
    maxHeight = 1080,
    quality = 0.8
  } = options;

  const [isCompressing, setIsCompressing] = useState(false);
  const [lastResult, setLastResult] = useState<CompressionResult | null>(null);

  const compressImage = useCallback(async (file: File): Promise<CompressionResult> => {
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
              
              const originalSize = file.size;
              const compressedSize = compressedFile.size;
              const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100;

              const result: CompressionResult = {
                compressedFile,
                originalFile: file,
                originalSize,
                compressedSize,
                compressionRatio
              };

              resolve(result);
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

  const handleImageCompression = useCallback(async (file: File): Promise<CompressionResult> => {
    // Verificar que sea una imagen
    if (!file.type.startsWith('image/')) {
      throw new Error('El archivo seleccionado no es una imagen válida');
    }

    setIsCompressing(true);

    try {
      const result = await compressImage(file);
      setLastResult(result);
      return result;
    } catch (error) {
      console.error('Error al comprimir la imagen:', error);
      throw error;
    } finally {
      setIsCompressing(false);
    }
  }, [compressImage]);

  const formatFileSize = useCallback((bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  return {
    isCompressing,
    lastResult,
    handleImageCompression,
    formatFileSize,
    compressImage
  };
};
