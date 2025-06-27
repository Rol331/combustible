'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Button from '@/components/ui/button';
import Input from '@/components/ui/input';
import { useTipoDocumentoEmpleado } from '@/hooks/useTipoDocumentoEmpleado';
import { TipoDocumentoEmpleadoInputSchema, tipoDocumentoEmpleadoInputSchema } from '../schemas/tipo-documento-empleado.schema';
import { TipoDocumentoEmpleado } from '@/types/tipo-documento-empleado.types';

interface TipoDocumentoEmpleadoFormProps {
  tipoDocumentoEmpleado?: TipoDocumentoEmpleado | null;
  onClose: () => void;
}

export function TipoDocumentoEmpleadoForm({ tipoDocumentoEmpleado, onClose }: TipoDocumentoEmpleadoFormProps) {
  const { 
    createTipoDocumentoEmpleado, 
    updateTipoDocumentoEmpleado, 
    isCreating, 
    isUpdating,
  } = useTipoDocumentoEmpleado();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TipoDocumentoEmpleadoInputSchema>({
    resolver: zodResolver(tipoDocumentoEmpleadoInputSchema),
    defaultValues: tipoDocumentoEmpleado ? {
      ...tipoDocumentoEmpleado,
    } : {
      nombre: '',
      estado: true,
    },
  });

  const onSubmit = async (data: TipoDocumentoEmpleadoInputSchema) => {
    try {
      if (tipoDocumentoEmpleado) {
        await updateTipoDocumentoEmpleado({ id: tipoDocumentoEmpleado.id, input: data });
      } else {
        await createTipoDocumentoEmpleado(data);
      }
      onClose();
    } catch (error) {
      console.error('Error al guardar tipo de documento de empleado:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-[var(--text-secondary)] mb-1">
            Nombre
          </label>
          <Input
            {...register('nombre')}
            placeholder="Ingrese el nombre"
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
          />
          <label className="text-sm font-medium text-[var(--text-secondary)]">
            Activo
          </label>
        </div>
      </div>

      <div className="flex justify-end space-x-2">
        <Button
          type="button"
          variant="secondary"
          onClick={onClose}
          disabled={isCreating || isUpdating}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={isCreating || isUpdating}
        >
          {tipoDocumentoEmpleado ? 'Actualizar' : 'Crear'}
        </Button>
      </div>
    </form>
  );
} 