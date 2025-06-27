import React from 'react';
import { useForm } from 'react-hook-form';
import { Rol, VRolInput } from '@/types/rol.types';
import Button from '@/components/ui/button';
import Input from '@/components/ui/input';
import Textarea from '@/components/ui/textarea';

interface RolFormProps {
  rol?: Rol;
  onSubmit: (data: VRolInput) => void;
  onCancel: () => void;
  isLoading: boolean;
}

export default function RolForm({
  rol,
  onSubmit,
  onCancel,
  isLoading,
}: RolFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<VRolInput>({
    defaultValues: {
      nombre: rol?.nombre || '',
      descripcion: rol?.descripcion || '',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label htmlFor="nombre" className="block text-sm font-medium text-[var(--text-secondary)]">
          Nombre
        </label>
        <Input
          id="nombre"
          type="text"
          {...register('nombre', { required: 'El nombre es requerido' })}
          className="mt-1"
        />
        {errors.nombre && (
          <p className="mt-1 text-sm text-red-500">{errors.nombre.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="descripcion" className="block text-sm font-medium text-[var(--text-secondary)]">
          Descripción
        </label>
        <Textarea
          id="descripcion"
          {...register('descripcion', { required: 'La descripción es requerida' })}
          className="mt-1"
        />
        {errors.descripcion && (
          <p className="mt-1 text-sm text-red-500">{errors.descripcion.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={isLoading}
        >
          {isLoading ? 'Guardando...' : rol ? 'Actualizar' : 'Crear'}
        </Button>
      </div>
    </form>
  );
} 