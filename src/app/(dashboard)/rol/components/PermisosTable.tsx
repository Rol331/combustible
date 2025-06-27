import React from 'react';
import { Acceso } from '@/types/acceso.types';
import { PermissionsMap } from '@/types/rol.types';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

interface PermisosTableProps {
  accesosAgrupados: Record<string, Acceso[]>;
  permissions: PermissionsMap;
  onPermissionChange: (acceso: Acceso, permiso: string, value: boolean) => void;
  isLoading?: boolean;
}

export default function PermisosTable({
  accesosAgrupados,
  permissions,
  onPermissionChange,
  isLoading = false,
}: PermisosTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner />
      </div>
    );
  }

  if (!accesosAgrupados || Object.keys(accesosAgrupados).length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-[var(--text-primary)]">No hay accesos disponibles</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 overflow-y-auto flex-1 p-5">
      {Object.entries(accesosAgrupados).map(([grupoId, accesosGrupo]) => {
        const grupoNombre = accesosGrupo[0]?.grupo_id?.nombre || 'Sin nombre de grupo';
        return (
          <div
            key={grupoId}
            className="border border-[var(--border-color)] overflow-hidden rounded-lg"
          >
            <div className="bg-[var(--content-bg)] px-4 py-2">
              <h3 className="text-[var(--text-primary)] text-sm font-medium">
                {grupoNombre}
              </h3>
            </div>

            <table className="min-w-full divide-y divide-white/10">
              <thead>
                <tr>
                  <th className="p-3 text-left text-xs font-semibold text-[var(--text-primary)]">
                    Acceso
                  </th>
                  <th className="p-3 text-center text-xs font-semibold text-[var(--text-primary)]">
                    Estado
                  </th>
                  {["ver", "crear", "editar", "eliminar"].map((permiso) => (
                    <th
                      key={permiso}
                      className="p-3 text-center text-xs font-semibold text-[var(--text-primary)]"
                    >
                      {permiso.charAt(0).toUpperCase() + permiso.slice(1)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {accesosGrupo.map((acceso) => (
                  <tr key={acceso.id} className="hover:bg-white/5">
                    <td className="p-3 text-xs w-1/6 text-[var(--text-primary)] border-t border-[var(--border-color)]">
                      {acceso.nombre}
                    </td>
                    <td className="p-3 text-center border-t border-[var(--border-color)]">
                      <span
                        className={`inline-block px-2 py-1 rounded-full text-xs ${
                          acceso.estado
                            ? "bg-green-500/20 text-green-400"
                            : "bg-red-500/20 text-red-400"
                        }`}
                      >
                        {acceso.estado ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    {["ver", "crear", "editar", "eliminar"].map((permiso) => (
                      <td
                        key={permiso}
                        className="p-3 text-center w-15 border-t border-[var(--border-color)]"
                      >
                        <div className="flex justify-center">
                          <input
                            type="checkbox"
                            className="w-6 h-6 bg-none border-2 border-emerald-400 rounded-full appearance-none cursor-pointer checked:bg-emerald-400 transition-all"
                            checked={permissions[acceso.id]?.[permiso as keyof typeof permissions[typeof acceso.id]] ?? false}
                            onChange={(e) => {
                              e.preventDefault();
                              onPermissionChange(acceso, permiso, e.target.checked);
                            }}
                          />
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
} 