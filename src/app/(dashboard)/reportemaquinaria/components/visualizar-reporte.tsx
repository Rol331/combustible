import { ReporteMaquinariaCompletoInput } from "@/types/reporte-maquinaria.types";
import { TruckIcon, UserIcon, DocumentIcon, PhotoIcon, WrenchScrewdriverIcon } from "@heroicons/react/24/outline";
import { useSistemaMaquinarias } from "@/hooks/useTipos";
import Button from "@/components/ui/button";

type VisualizarReporteInput = Omit<ReporteMaquinariaCompletoInput, 'sistemas_maquinaria'> & {
  sistemas_maquinaria?: {
    id: string;
    sistema_maquinaria_id: string;
    descripcion?: string;
  }[];
};

interface VisualizarReporteProps {
  reporte: VisualizarReporteInput;
  onClose: () => void;
}

export const VisualizarReporte = ({ reporte, onClose }: VisualizarReporteProps) => {
  const { data: sistemaMaquinarias } = useSistemaMaquinarias();

  return (
    <div className="grid grid-cols-1 gap-2">
      {/* Datos de la maquinaria */}
      <div className="rounded-lg border border-[var(--border-color)]">
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-color)]">      
          {/* Información de Maquinaria */}
          <div className="flex items-center gap-3 p-2">
            <div className="flex-shrink-0">
              <TruckIcon className="w-6 h-6 text-cyan-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold">
                {typeof reporte.maquinaria_id === 'string' ? reporte.maquinaria_id : reporte.maquinaria_id.id}
              </div>
            </div>
          </div>

          {/* Información del Operador */}
          <div className="flex items-center gap-3 p-2">
            <div className="flex-shrink-0">
              <UserIcon className="w-6 h-6 text-cyan-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold">
                Operador
              </div>
              <div className="text-xs text-gray-600">
                {typeof reporte.empleado_id === 'string' ? reporte.empleado_id : reporte.empleado_id.id}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Datos del Reporte */}
      <div className="space-y-2">
        <h3 className="font-bold text-xs">
          Datos del Reporte
        </h3>
        <div className="p-2 rounded-lg border border-[var(--border-color)]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-bold mb-1">Tipo de Reporte</label>
              <div className="text-xs text-gray-600">
                {typeof reporte.reporte_tipo_id === 'string' ? reporte.reporte_tipo_id : reporte.reporte_tipo_id.id}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Importancia</label>
              <div className="text-xs text-gray-600">
                {reporte.importancia}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Horómetro</label>
              <div className="text-xs text-gray-600">
                {reporte.horometro}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Fecha</label>
              <div className="text-xs text-gray-600">
                {new Date(reporte.fecha).toLocaleDateString("es-ES")}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Estado</label>
              <div className="text-xs text-gray-600">
                {reporte.estado}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Reportó</label>
              <div className="text-xs text-gray-600">
                {typeof reporte.usuario_id === 'string' ? reporte.usuario_id : reporte.usuario_id.id}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sistemas de Maquinaria */}
      <div className="space-y-2">
        <h3 className="font-bold text-xs">
          Sistemas de Maquinaria
        </h3>
        <div className="p-2 rounded-lg border border-[var(--border-color)]">
          <div className="flex flex-wrap gap-2 p-3 border border-[var(--border-color)] rounded-md">
            {reporte.sistemas_maquinaria?.map((sistema) => {
              const sistemaInfo = sistemaMaquinarias?.find((s) => s.id === sistema.sistema_maquinaria_id);
              return (
                <div
                  key={sistema.id}
                  className="flex items-center gap-2 px-3 py-1.5 bg-blue-100 text-blue-800 rounded-full text-xs font-medium"
                >
                  <WrenchScrewdriverIcon className="w-3.5 h-3.5" />
                  <span>{sistemaInfo?.nombre || sistema.sistema_maquinaria_id}</span>
                  {sistema.descripcion && (
                    <span className="text-blue-600">({sistema.descripcion})</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Descripción */}
      <div className="space-y-2">
        <label className="block text-xs font-bold mb-2">Descripción</label>
        <div className="p-2 rounded-lg border border-[var(--border-color)]">
          <p className="text-xs text-gray-600 whitespace-pre-wrap">
            {reporte.descripcion}
          </p>
        </div>
      </div>

      {/* Archivos */}
      {reporte.archivos && reporte.archivos.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-bold text-xs">
            Archivos Adjuntos
          </h3>
          <div className="p-2 rounded-lg border border-[var(--border-color)]">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {reporte.archivos.map((archivo) => (
                <div
                  key={archivo.id}
                  className="flex items-center justify-between p-1 border border-[var(--border-color)] rounded-md"
                >
                  <div 
                    className="flex items-center gap-2 cursor-pointer hover:text-blue-500 transition-colors"
                    onClick={() => window.open(archivo.url, '_blank')}
                  >
                    {archivo.tipo === "imagen" ? (
                      <PhotoIcon className="w-5 h-5 text-gray-500" />
                    ) : (
                      <DocumentIcon className="w-5 h-5 text-gray-500" />
                    )}
                    <span className="text-xs truncate max-w-[150px]">
                      {archivo.url?.split('-').pop()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-end mt-4">
        <Button
          variant="secondary"
          onClick={onClose}
          className="px-4 py-2"
        >
          Cerrar
        </Button>
      </div>
    </div>
  );
}; 