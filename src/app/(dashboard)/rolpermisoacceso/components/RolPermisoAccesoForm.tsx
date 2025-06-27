import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RolPermisoAcceso, VRolPermisoAccesoInput } from '@/types/rolpermisoacceso.types';
import { rolPermisoAccesoSchema } from '../schemas/rolpermisoacceso.schema';
import Button from '@/components/ui/button';
import Input from '@/components/ui/input';

interface RolPermisoAccesoFormProps {
  rolPermisoAcceso?: RolPermisoAcceso;
  onSubmit: (data: VRolPermisoAccesoInput) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export default function RolPermisoAccesoForm({
  rolPermisoAcceso,
  onSubmit,
  onCancel,
  isLoading
}: RolPermisoAccesoFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<VRolPermisoAccesoInput>({
    resolver: zodResolver(rolPermisoAccesoSchema),
    defaultValues: rolPermisoAcceso ? {
      acceso_id: rolPermisoAcceso.acceso_id,
      permiso_id: rolPermisoAcceso.permiso_id.id,
      rol_id: rolPermisoAcceso.rol_id
    } : undefined
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-white/70 mb-1">
          Acceso ID
        </label>
        <Input
          {...register('acceso_id')}
          type="text"
          className="w-full"
        />
        {errors.acceso_id && (
          <p className="text-red-500 text-sm mt-1">{errors.acceso_id.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-white/70 mb-1">
          Permiso ID
        </label>
        <Input
          {...register('permiso_id')}
          type="text"
          className="w-full"
        />
        {errors.permiso_id && (
          <p className="text-red-500 text-sm mt-1">{errors.permiso_id.message}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-white/70 mb-1">
          Rol ID
        </label>
        <Input
          {...register('rol_id')}
          type="text"
          className="w-full"
        />
        {errors.rol_id && (
          <p className="text-red-500 text-sm mt-1">{errors.rol_id.message}</p>
        )}
      </div>

      <div className="flex justify-end gap-2 mt-6">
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
          {isLoading ? 'Guardando...' : 'Guardar'}
        </Button>
      </div>
    </form>
  );
} 