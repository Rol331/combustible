'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Input from '@/components/ui/input';
import { useDocumento } from '@/hooks/useDocumento';
import { DocumentoInputSchema, documentoInputSchema } from '../schemas/documento.schema';
import { Documento } from '@/types/documento.types';

interface DocumentoFormProps {
  documento?: Documento | null;
  onClose: () => void;
}

export function DocumentoForm({ documento, onClose }: DocumentoFormProps) {
  const { 
    createDocumento, 
    updateDocumento, 
    isCreating, 
    isUpdating,
  } = useDocumento();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DocumentoInputSchema>({
    resolver: zodResolver(documentoInputSchema),
    defaultValues: documento ? {
      ...documento,
    } : {
      nombre: '',
      estado: true,
    },
  });

  const onSubmit = async (data: DocumentoInputSchema) => {
    try {
      if (documento) {
        await updateDocumento({ id: documento.id, data });
      } else {
        await createDocumento(data);
      }
      onClose();
    } catch (error) {
      console.error('Error al guardar documento:', error);
    }
  };

  return (
    <form id="documento-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">
            Nombre
          </label>
          <Input
            {...register('nombre')}
            placeholder="Ingrese el nombre"
            disabled={isCreating || isUpdating}
          />
          {errors.nombre && (
            <p className="mt-1 text-sm text-red-500">{errors.nombre.message}</p>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            {...register('estado')}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            disabled={isCreating || isUpdating}
          />
          <label className="text-sm font-medium text-[var(--text-secondary)]">
            Activo
          </label>
        </div>
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isCreating || isUpdating}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isCreating ? 'Creando...' : isUpdating ? 'Actualizando...' : documento ? 'Actualizar' : 'Crear'}
        </button>
      </div>
    </form>
  );
} 