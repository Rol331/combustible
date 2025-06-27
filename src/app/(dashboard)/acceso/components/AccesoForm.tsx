import { useState } from 'react';
import { Acceso, VAccesoInput } from '../../../../types/acceso.types';
import Button from '@/components/ui/button';
import Input from '@/components/ui/input';
import Select from '@/components/ui/select';
import { useGrupoAcceso } from '../../../../hooks/useGrupoAcceso';
import { GrupoAcceso } from '../../../../types/grupoacceso.types';

interface AccesoFormProps {
  acceso?: Acceso;
  onSubmit: (data: VAccesoInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export default function AccesoForm({ acceso, onSubmit, onCancel, isLoading = false }: AccesoFormProps) {
  const { gruposAcceso } = useGrupoAcceso();
  
  const [formData, setFormData] = useState<VAccesoInput>({
    ruta: acceso?.ruta || '',
    grupo_id: acceso?.grupo_id?.id || '',
    nombre: acceso?.nombre || '',
    tipo: acceso?.tipo || 'acceso',
    parent_id: acceso?.parent_id || '',
    orden: acceso?.orden || 0,
    icono: acceso?.icono || '',
    estado: acceso?.estado ?? true,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="ruta" className="block text-sm font-medium text-[var(--text-secondary)]/70 mb-1">
            Ruta
          </label>
          <Input
            id="ruta"
            name="ruta"
            value={formData.ruta}
            onChange={handleChange}
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label htmlFor="grupo_id" className="block text-sm font-medium text-[var(--text-secondary)]/70 mb-1">
            Grupo de Acceso
          </label>
          <Select
            id="grupo_id"
            name="grupo_id"
            value={formData.grupo_id}
            onChange={handleChange}
            required
            disabled={isLoading}
          >
            <option value="">Seleccione un grupo</option>
            {gruposAcceso.map((grupo: GrupoAcceso) => (
              <option key={grupo.id} value={grupo.id}>
                {grupo.nombre}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor="nombre" className="block text-sm font-medium text-[var(--text-secondary)]/70 mb-1">
            Nombre
          </label>
          <Input
            id="nombre"
            name="nombre"
            value={formData.nombre}
            onChange={handleChange}
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label htmlFor="tipo" className="block text-sm font-medium text-[var(--text-secondary)]/70 mb-1">
            Tipo
          </label>
          <Select
            id="tipo"
            name="tipo"
            value={formData.tipo}
            onChange={handleChange}
            required
            disabled={isLoading}
          >
            <option value="">Seleccione un tipo</option>
            <option value="acceso">Acceso</option>
            <option value="subacceso">Subacceso</option>
          </Select>
        </div>

        <div>
          <label htmlFor="parent_id" className="block text-sm font-medium text-[var(--text-secondary)]/70 mb-1">
            Parent ID
          </label>
          <Input
            id="parent_id"
            name="parent_id"
            value={formData.parent_id}
            onChange={handleChange}
            disabled={isLoading}
          />
        </div>

        <div>
          <label htmlFor="orden" className="block text-sm font-medium text-[var(--text-secondary)]/70 mb-1">
            Orden
          </label>
          <Input
            id="orden"
            name="orden"
            type="number"
            value={formData.orden}
            onChange={handleChange}
            required
            disabled={isLoading}
          />
        </div>

        <div>
          <label htmlFor="icono" className="block text-sm font-medium text-[var(--text-secondary)]/70 mb-1">
            Icono
          </label>
          <Input
            id="icono"
            name="icono"
            value={formData.icono}
            onChange={handleChange}
            disabled={isLoading}
          />
        </div>

        <div>
          <label htmlFor="estado" className="block text-sm font-medium text-[var(--text-secondary)]/70 mb-1">
            Estado
          </label>
          <Select
            id="estado"
            name="estado"
            value={formData.estado.toString()}
            onChange={(e) => setFormData(prev => ({ ...prev, estado: e.target.value === 'true' }))}
            required
            disabled={isLoading}
          >
            <option value="true">Activo</option>
            <option value="false">Inactivo</option>
          </Select>
        </div>
      </div>

      <div className="flex justify-end gap-3 mt-6">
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
          {isLoading ? 'Guardando...' : acceso ? 'Actualizar' : 'Crear'}
        </Button>
      </div>
    </form>
  );
} 