import { useState } from 'react';
import { GrupoAcceso, VGrupoAccesoInput } from '../../../../types/grupoacceso.types';
import Button from '@/components/ui/button';

interface GrupoAccesoFormProps {
  grupoAcceso?: GrupoAcceso;
  onSubmit: (data: VGrupoAccesoInput) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export default function GrupoAccesoForm({
  grupoAcceso,
  onSubmit,
  onCancel,
  isLoading = false
}: GrupoAccesoFormProps) {
  const [formData, setFormData] = useState<VGrupoAccesoInput>({
    nombre: grupoAcceso?.nombre || '',
    orden: grupoAcceso?.orden || 0
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="nombre" className="block text-sm font-medium text-[var(--text-primary)] mb-1">
          Nombre
        </label>
        <input
          type="text"
          id="nombre"
          value={formData.nombre}
          onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
          className="w-full px-3 py-2 bg-[var(--content-bg)] border border-[var(--border-color)] rounded-md text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      <div>
        <label htmlFor="orden" className="block text-sm font-medium text-[var(--text-primary)] mb-1">
          Orden
        </label>
        <input
          type="number"
          id="orden"
          value={formData.orden}
          onChange={(e) => setFormData({ ...formData, orden: parseInt(e.target.value) })}
          className="w-full px-3 py-2 bg-[var(--content-bg)] border border-[var(--border-color)] rounded-md text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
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