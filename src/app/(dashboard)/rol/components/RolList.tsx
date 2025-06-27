import React from 'react';
import { Rol } from '@/types/rol.types';
import Button from '@/components/ui/button';
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline';

interface RolListProps {
  roles: Rol[];
  selectedRolId: string | null;
  onSelect: (rol: Rol) => void;
  onEdit: (rol: Rol) => void;
  onDelete: (id: string, name: string) => void;
  isUpdating: boolean;
  isDeleting: boolean;
}

export default function RolList({
  roles,
  selectedRolId,
  onSelect,
  onEdit,
  onDelete,
  isUpdating,
  isDeleting,
}: RolListProps) {
  const handleRolSelect = (rol: Rol) => {
    // Forzar la actualización inmediata
    if (selectedRolId !== rol.id) {
      onSelect(rol);
    }
  };

  return (
    <div className="overflow-y-auto flex-1">
      <div className="divide-y divide-white/10">
        {roles.map((rol) => (
          <div
            key={rol.id}
            className={`p-4 hover:bg-white/5 cursor-pointer transition-colors border-b border-[var(--border-color)] ${
              selectedRolId === rol.id ? 'bg-white/10' : ''
            }`}
            onClick={() => handleRolSelect(rol)}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[var(--text-primary)] text-sm font-medium">{rol.nombre}</h3>
                <p className="text-[var(--text-primary)] text-xs mt-1">{rol.descripcion}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="info"
                  light
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(rol);
                  }}
                  disabled={isUpdating}
                  className='p-2 rounded-lg transition-colors duration-200'
                >
                  <PencilIcon className="w-4" />
                </Button>
                <Button
                  variant="danger"
                  light
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(rol.id, rol.nombre);
                  }}
                  disabled={isDeleting}
                  className='p-2 rounded-lg transition-colors duration-200'
                >
                  <TrashIcon className="w-4" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
} 