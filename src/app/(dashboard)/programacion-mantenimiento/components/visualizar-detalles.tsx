import React from "react";
import { TruckIcon, UserIcon } from "@heroicons/react/24/outline";
import Button from "@/components/ui/button";

interface VisualizarDetallesProps {
  onClose: () => void;
}

export const VisualizarDetalles: React.FC<VisualizarDetallesProps> = ({ onClose }) => {
  // Aquí obtendremos los datos de la orden de trabajo usando el programacionId
  // Por ahora usaremos datos de ejemplo
  const ordenTrabajo = {
    numero: "OT-123456",
    fecha_inicio: "2024-03-20",
    fecha_compra: "2024-03-20",
    fecha_fin: "2024-03-25",
    ubicacion: "Obra Principal",
    horometro: 1500,
    descripcion: "Mantenimiento preventivo programado",
    personal: [
      {
        id: "1",
        nombre: "Juan Pérez",
        actividades: [
          {
            descripcion: "Cambio de aceite",
            fecha_plan: "2024-03-20",
            estado: "pendiente"
          }
        ]
      }
    ],
    recursos: [
      {
        nombre: "Aceite Motor",
        codigo: "ACE-001",
        cantidad: 2,
        tipo: "consumo",
        precio: 150.00
      }
    ]
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      {/* Datos de la maquinaria */}
      <div className="rounded-lg border border-[var(--border-color)]">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-color)]">      
          {/* Información de Maquinaria */}
          <div className="flex items-center gap-2 p-2">
            <div className="flex-shrink-0">
              <TruckIcon className="w-6 text-cyan-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">
                Maquinaria XYZ
              </div>
              <div className="text-xs text-gray-500 truncate">
                Código: MAQ-001 | Obra: Obra Principal
              </div>
            </div>
          </div>

          {/* Información del Operador */}
          <div className="flex items-center gap-2 p-2">
            <div className="flex-shrink-0">
              <UserIcon className="w-6 text-cyan-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">
                Operador
              </div>
              <div className="text-xs text-gray-600 truncate">
                Carlos Rodríguez | DNI: 12345678
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Datos de la OT */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Datos de la Orden de Trabajo
        </h3>
        <div className="text-xs grid grid-cols-2 md:grid-cols-4 border border-[var(--border-color)] rounded-lg p-2">
          <div className="flex gap-1">
            <span className="font-semibold">Número OT:</span>
            <p className="font-bold text-cyan-500">{ordenTrabajo.numero}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Fecha Inicio:</span>
            <p>{ordenTrabajo.fecha_inicio}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Fecha Compra:</span>
            <p>{ordenTrabajo.fecha_compra}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Fecha Fin:</span>
            <p>{ordenTrabajo.fecha_fin}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Ubicación:</span>
            <p>{ordenTrabajo.ubicacion}</p>
          </div>
          <div className="flex gap-1">
            <span className="font-semibold">Horómetro:</span>
            <p>{ordenTrabajo.horometro}</p>
          </div>
        </div>
      </div>

      {/* Personal y Actividades */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Personal y Actividades
        </h3>
        <div className="space-y-4">
          {ordenTrabajo.personal.map((persona) => (
            <div key={persona.id} className="border border-[var(--border-color)] rounded-lg overflow-hidden">
              <div className="bg-gray-50 px-2 py-1 border-b border-[var(--border-color)]">
                <span className="text-xs font-bold">{persona.nombre}</span>
              </div>
              <div className="p-2">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="p-2 border border-[var(--border-color)]">Descripción</th>
                        <th className="p-2 border border-[var(--border-color)]">Fecha plan</th>
                        <th className="p-2 border border-[var(--border-color)]">Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {persona.actividades.map((actividad, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="p-2 border border-[var(--border-color)]">
                            {actividad.descripcion}
                          </td>
                          <td className="p-2 border border-[var(--border-color)]">
                            {actividad.fecha_plan}
                          </td>
                          <td className="p-2 border border-[var(--border-color)] text-center">
                            {actividad.estado}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recursos */}
      <div>
        <h3 className="font-bold text-xs mb-2">
          Recursos
        </h3>
        <div className="overflow-x-auto border border-[var(--border-color)] rounded-lg">
          <table className="min-w-full">
            <thead>
              <tr className="bg-[var(--content-bg)] border-b border-[var(--border-color)]">
                <th className="p-1 text-left font-semibold text-xs">Recurso</th>
                <th className="p-1 text-center font-semibold text-xs w-24">Cantidad</th>
                <th className="p-1 text-center font-semibold text-xs w-24">Tipo</th>
                <th className="p-1 text-center font-semibold text-xs w-24">Precio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {ordenTrabajo.recursos.map((recurso, index) => (
                <tr key={index} className="hover:bg-gray-50/50">
                  <td className="p-1 text-xs">
                    <div>
                      <span>{recurso.nombre}</span>
                      <span className="text-[10px] text-[var(--text-secondary)] ml-1">
                        ({recurso.codigo})
                      </span>
                    </div>
                  </td>
                  <td className="p-1 text-center text-xs">
                    {recurso.cantidad}
                  </td>
                  <td className="p-1 text-center text-xs">
                    {recurso.tipo === 'consumo' ? 'Consumo' : 'Préstamo'}
                  </td>
                  <td className="p-1 text-xs text-center">
                    S/ {recurso.precio.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-5">
        <Button
          variant="secondary"
          type="button"
          onClick={onClose}
        >
          Cerrar
        </Button>
      </div>
    </div>
  );
}; 