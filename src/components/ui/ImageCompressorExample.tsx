import React, { useState } from 'react';
import ImageCompressor from './ImageCompressor';
import { useImageCompression } from '../../hooks/useImageCompression';

export const ImageCompressorExample: React.FC = () => {
  const [compressedFiles, setCompressedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  // Ejemplo usando el componente ImageCompressor
  const handleImageCompressed = (compressedFile: File, originalFile: File) => {
    console.log('Imagen comprimida:', {
      original: originalFile.name,
      originalSize: originalFile.size,
      compressedSize: compressedFile.size,
      reduction: ((originalFile.size - compressedFile.size) / originalFile.size * 100).toFixed(1) + '%'
    });

    setCompressedFiles(prev => [...prev, compressedFile]);
    
    // Crear URL de preview
    const url = URL.createObjectURL(compressedFile);
    setPreviewUrls(prev => [...prev, url]);
  };

  // Ejemplo usando el hook useImageCompression
  const { 
    isCompressing, 
    handleImageCompression, 
    formatFileSize, 
    lastResult 
  } = useImageCompression({
    maxWidth: 1200,
    maxHeight: 800,
    quality: 0.8
  });

  const handleFileInput = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const result = await handleImageCompression(file);
      console.log('Resultado de compresión:', result);
    } catch (error) {
      console.error('Error:', error);
      alert('Error al comprimir la imagen');
    }
  };

  return (
    <div className="p-6 space-y-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">
        Ejemplos de Compresión de Imágenes
      </h2>

      {/* Ejemplo 1: Usando el componente ImageCompressor */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-700">
          Ejemplo 1: Componente ImageCompressor
        </h3>
        <ImageCompressor
          onImageCompressed={handleImageCompressed}
          quality={0.8}
          maxWidth={1920}
          maxHeight={1080}
          className="max-w-md"
        />
      </div>

      {/* Ejemplo 2: Usando el hook useImageCompression */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-700">
          Ejemplo 2: Hook useImageCompression
        </h3>
        <div className="space-y-4">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileInput}
            disabled={isCompressing}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
          
          {isCompressing && (
            <div className="flex items-center space-x-2 text-blue-600">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span>Comprimiendo imagen...</span>
            </div>
          )}

          {lastResult && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">Resultado de la compresión:</h4>
              <div className="text-sm text-blue-700 space-y-1">
                <div className="flex justify-between">
                  <span>Archivo:</span>
                  <span>{lastResult.originalFile.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tamaño original:</span>
                  <span>{formatFileSize(lastResult.originalSize)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tamaño comprimido:</span>
                  <span>{formatFileSize(lastResult.compressedSize)}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Reducción:</span>
                  <span className="text-green-600">{lastResult.compressionRatio.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Ejemplo 3: Compresión personalizada */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-700">
          Ejemplo 3: Compresión personalizada (alta calidad)
        </h3>
        <ImageCompressor
          onImageCompressed={handleImageCompressed}
          quality={0.95}
          maxWidth={800}
          maxHeight={600}
          className="max-w-md"
        >
          <div className="border-2 border-dashed border-purple-300 rounded-lg p-6 text-center hover:border-purple-400 transition-colors bg-purple-50">
            <div className="text-purple-600">
              <svg className="mx-auto h-12 w-12 text-purple-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="mt-2 text-sm font-medium">Alta calidad (95%)</p>
              <p className="mt-1 text-xs text-purple-500">Máximo 800x600px</p>
            </div>
          </div>
        </ImageCompressor>
      </div>

      {/* Ejemplo 4: Compresión para móviles */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-700">
          Ejemplo 4: Compresión optimizada para móviles
        </h3>
        <ImageCompressor
          onImageCompressed={handleImageCompressed}
          quality={0.7}
          maxWidth={640}
          maxHeight={480}
          className="max-w-md"
        >
          <div className="border-2 border-dashed border-green-300 rounded-lg p-6 text-center hover:border-green-400 transition-colors bg-green-50">
            <div className="text-green-600">
              <svg className="mx-auto h-12 w-12 text-green-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="mt-2 text-sm font-medium">Optimizado para móviles</p>
              <p className="mt-1 text-xs text-green-500">70% calidad, máximo 640x480px</p>
            </div>
          </div>
        </ImageCompressor>
      </div>

      {/* Preview de imágenes comprimidas */}
      {compressedFiles.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-700">
            Imágenes Comprimidas ({compressedFiles.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {compressedFiles.map((file, index) => (
              <div key={index} className="border rounded-lg p-4 bg-gray-50">
                <img
                  src={previewUrls[index]}
                  alt={`Preview ${index + 1}`}
                  className="w-full h-32 object-cover rounded mb-2"
                />
                <p className="text-sm text-gray-600 truncate">{file.name}</p>
                <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageCompressorExample;
