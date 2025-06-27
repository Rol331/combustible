"use client";

import { Maquinaria } from "@/types/maquinaria.types";
import { ReporteMaquinariaCompletoForm } from "@/app/(dashboard)/reportemaquinaria/components/reporte-maquinaria-completo-form";

interface ReporteFormProps {
  maquinaria: Maquinaria | null;
  onClose: () => void;
}

export const ReporteForm = ({ maquinaria, onClose }: ReporteFormProps) => {
  if (!maquinaria) return null;

  return (
    <ReporteMaquinariaCompletoForm
      onClose={onClose}
      initialMaquinariaId={maquinaria.id}
      disableMaquinariaSelect={true}
      isCreateOnly={true}
    />
  );
}; 