/* eslint-disable jsx-a11y/alt-text */
import { Document, Page, Text, View, StyleSheet, PDFViewer, Image } from '@react-pdf/renderer';
import { OrdenTrabajoCompleta } from '@/types/ordentrabajo.types';
import { useObra, useEmpleados, useReporteTipos } from "@/hooks/useTipos";
import { getMaquinariaById, getItemById } from "@/lib/db/indexedDB";
import { DBStore } from "@/lib/db/indexedDB";
import { Usuario } from "@/types/tipos.types";
import { Maquinaria } from "@/types/maquinaria.types";
import { useEffect, useState, useMemo, useCallback } from 'react';

interface Recurso {
  id: string;
  nombre: string;
  codigo: string;
  descripcion?: string;
  cantidad?: number;
  unidad?: string;
}

interface Informe {
  id: string;
  codigo: string;
  maquinaria_id: string;
  usuario_id: string;
  descripcion: string;
  estado: string;
  horometro?: number;
  fecha?: string;
  importancia?: string;
  informe_actividad: {
    id: string;
    descripcion: string;
  }[];
  informe_archivo: {
    id: string;
    url: string;
    tipo: string;
  }[];
}

// Estilos para el PDF
const styles = StyleSheet.create({
  page: {
    padding: 20,
    fontSize: 10,
    backgroundColor: '#FFFFFF',
  },
  header: {
    marginBottom: 8,
  },
  title: {
    fontSize: 12,
    marginBottom: 8,
    textAlign: 'center',
    color: '#1F2937',
  },
  section: {
    marginBottom: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 11,
    marginBottom: 4,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
    gap: 8,
  },
  gridItem: {
    width: '48%',
    padding: 4,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 4,
    padding: 4,
  },
  label: {
    width: '30%',
    fontWeight: 'bold',
    fontSize: 9,
    color: '#1F2937',
  },
  value: {
    width: '70%',
    fontSize: 9,
    color: '#1F2937',
  },
  table: {
    display: 'flex',
    width: 'auto',
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 4,
  },
  tableRow: {
    flexDirection: 'row',
    minHeight: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tableCol: {
    width: '25%',
    padding: 4,
  },
  tableCell: {
    margin: 2,
    fontSize: 8,
    color: '#1F2937',
  },
  statusBadge: {
    padding: 2,
    borderRadius: 4,
    fontSize: 8,
    backgroundColor: '#F3F4F6',
  },
  statusBadgePendiente: {
    backgroundColor: '#FEF3C7',
    color: '#1F2937',
  },
  statusBadgeProceso: {
    backgroundColor: '#DBEAFE',
    color: '#1F2937',
  },
  statusBadgeCompletado: {
    backgroundColor: '#D1FAE5',
    color: '#1F2937',
  },
  cyanText: {
    color: '#1F2937',
  },
  grayText: {
    color: '#1F2937',
    fontSize: 8,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginVertical: 8,
  },
  informeHeader: {
    backgroundColor: '#EFF6FF',
    padding: 12,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  informeHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  informeHeaderRight: {
    backgroundColor: '#F3F4F6',
    padding: '4 8',
    borderRadius: 4,
    maxWidth: '40%',
  },
  informeCode: {
    fontSize: 9,
    color: '#1F2937',
    textOverflow: 'ellipsis',
    overflow: 'hidden',
  },
  informeTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 0,
  },
  informeSubtitle: {
    fontSize: 9,
    color: '#6B7280',
  },
  informeContent: {
    padding: 8,
  },
  informeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
    gap: 8,
  },
  informeGridItem: {
    width: '23%',
    padding: 4,
  },
  informeDescription: {
    backgroundColor: '#F9FAFB',
    padding: 6,
    borderRadius: 4,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  informeActivities: {
    marginTop: 8,
  },
  informeActivity: {
    backgroundColor: '#F9FAFB',
    padding: 6,
    borderRadius: 4,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  informeFiles: {
    marginTop: 8,
  },
  informeFile: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 4,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  fileImage: {
    width: 300,
    height: 200,
    objectFit: 'contain',
    marginVertical: 8,
    borderRadius: 4,
  },
  fileInfo: {
    marginBottom: 8,
    fontSize: 9,
    color: '#1F2937',
  },
  maquinariaSection: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  maquinariaGrid: {
    flexDirection: 'row',
  },
  maquinariaColumn: {
    flex: 1,
    padding: 8,
    borderRightWidth: 1,
    borderRightColor: '#E5E7EB',
  },
  maquinariaColumnLast: {
    flex: 1,
    padding: 8,
  },
  maquinariaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  maquinariaIcon: {
    marginRight: 8,
  },
  maquinariaTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  maquinariaSubtitle: {
    fontSize: 9,
    color: '#1F2937',
  },
  maquinariaInfo: {
    fontSize: 9,
    color: '#1F2937',
  },
  maquinariaInfoSecondary: {
    fontSize: 10,
    color: '#1F2937',
  },
});

interface OrdenTrabajoPDFProps {
  orden: OrdenTrabajoCompleta;
}

const formatDateForInput = (timestamp: string | number) => {
    if (!timestamp) return '';
    
    if (typeof timestamp === 'string' && timestamp.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return timestamp;
    }
    
    if (typeof timestamp === 'string' && timestamp.includes('T')) {
      return timestamp.split('T')[0];
    }
    
    const date = new Date(Number(timestamp));
    if (isNaN(date.getTime())) return '';
    
    return date.toISOString().split('T')[0];
  };

const OrdenTrabajoPDF: React.FC<OrdenTrabajoPDFProps> = ({ orden }) => {
  const { data: obras } = useObra();
  const { data: empleados } = useEmpleados();
  const { data: tiposReporte } = useReporteTipos();
  const [maquinaria, setMaquinaria] = useState<Maquinaria | null>(null);
  const [reporteUsuario, setReporteUsuario] = useState<Usuario | null>(null);
  const [informeUsuario, setInformeUsuario] = useState<Usuario | null>(null);
  const [recursos, setRecursos] = useState<Recurso[]>([]);

  const obra = useMemo(() => {
    if (!maquinaria) return null;
    const id = typeof maquinaria.obra_id === "object" ? maquinaria.obra_id.id : maquinaria.obra_id;
    return obras?.find((o) => o.id === id) || null;
  }, [maquinaria, obras]);

  const empleado = useMemo(() => {
    if (!maquinaria) return null;
    return maquinaria.empleado_asignado || null;
  }, [maquinaria]);

  const tipoReporte = useMemo(() => {
    if (!orden?.evento?.reporte_tipo_id) return null;
    
    const id = typeof orden.evento.reporte_tipo_id === "object"
      ? (orden.evento.reporte_tipo_id as { id: string }).id
      : orden.evento.reporte_tipo_id;
    return tiposReporte?.find((t) => t.id === id) || null;
  }, [orden, tiposReporte]);

  const initializeInformeUsuario = useCallback(async () => {
    if (!orden?.informe) return;
    const informe = Array.isArray(orden.informe) ? orden.informe[0] : orden.informe;
    if (informe?.usuario_id) {
      const usuario = await getItemById<Usuario>(DBStore.USUARIOS, informe.usuario_id);
      setInformeUsuario(usuario || null);
    }
  }, [orden]);

  useEffect(() => {
    if (!orden) return;

    const initializeMaquinaria = async () => {
      if (!orden.evento) return;
      const maquinariaId = typeof orden.evento.maquinaria_id === "object" 
        ? (orden.evento.maquinaria_id as { id: string }).id 
        : orden.evento.maquinaria_id;
      
      if (maquinariaId) {
        const maquinariaData = await getMaquinariaById(maquinariaId);
        setMaquinaria(maquinariaData || null);
      }
    };

    const initializeReporteUsuario = async () => {
      if (!orden.evento) return;
      const usuarioId = orden.evento.usuario_id;
      if (usuarioId) {
        const usuario = await getItemById<Usuario>(DBStore.USUARIOS, usuarioId);
        setReporteUsuario(usuario || null);
      }
    };

    const initializeRecursos = async () => {
      if (!orden.recursos) return;
      try {
        const recursosData = await Promise.all(
          orden.recursos.map(async (r) => {
            const recurso = await getItemById(DBStore.RECURSOS, r.recurso_id);
            return recurso;
          })
        );
        setRecursos(recursosData.filter(Boolean) as Recurso[]);
      } catch (error) {
        console.error('Error al cargar recursos:', error);
      }
    };

    initializeMaquinaria();
    initializeReporteUsuario();
    initializeInformeUsuario();
    initializeRecursos();
  }, [orden, initializeInformeUsuario]);

  const getStatusStyle = (estado: string) => {
    switch (estado) {
      case 'pendiente':
        return styles.statusBadgePendiente;
      case 'proceso':
        return styles.statusBadgeProceso;
      case 'completado':
        return styles.statusBadgeCompletado;
      default:
        return {};
    }
  };

  if (!orden || !orden.personal) {
    return null;
  }

  // Normalizar los datos del informe
  let informe: Informe | null = null;
  if (orden?.informe) {
    if (Array.isArray(orden.informe)) {
      informe = orden.informe[0] as Informe;
    } else {
      informe = orden.informe as Informe;
    }
  }

  return (
    <PDFViewer style={{ width: '100%', height: '100vh' }}>
      <Document>
        <Page size="A4" style={styles.page}>
          {/* Encabezado */}
          <View style={styles.header}>
            <Text style={styles.title}>ORDEN DE TRABAJO - {orden.ordenTrabajo.numero}</Text>
          </View>

          {/* Datos de la maquinaria */}
          <View style={styles.maquinariaSection}>
            <View style={styles.maquinariaGrid}>
              {/* Información de Maquinaria */}
              <View style={styles.maquinariaColumn}>
                <View style={styles.maquinariaHeader}>
                  <Text style={styles.maquinariaTitle}>{maquinaria?.nombre || "-"}</Text>
                </View>
                <Text style={styles.maquinariaInfo}>
                    
                </Text>
                <Text style={styles.maquinariaInfoSecondary}>
                    Código: {maquinaria?.codigo || "-"} | 
                    Placa: {maquinaria?.placa || "-"} | 
                    Obra: {obra?.nombre || "-"}
                </Text>
              </View>

              {/* Información del Operador */}
              <View style={styles.maquinariaColumnLast}>
                <View style={styles.maquinariaHeader}>
                  <Text style={styles.maquinariaTitle}>Operador</Text>
                </View>
                <Text style={styles.maquinariaInfo}>
                  
                </Text>
                <Text style={styles.maquinariaInfoSecondary}>
                  {empleado?.nombres || "-"} {empleado?.apellidos || "-"} | 
                  DNI: {empleado?.dni || "-"} | 
                  Fecha: {empleado?.fecha_asignacion
                    ? new Date(empleado.fecha_asignacion).toLocaleDateString("es-ES")
                    : "-"} | 
                  Estado: {empleado?.estado_asignacion ? "Activo" : "Inactivo"}
                </Text>
              </View>
            </View>
          </View>

          {/* Datos de la planificación */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Datos de la Planificación</Text>
            <View style={styles.grid}>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Código:</Text>
                <Text style={[styles.value, styles.cyanText]}>{orden.evento?.codigo || "-"}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Tipo de Reporte:</Text>
                <Text style={[styles.value, styles.cyanText]}>{tipoReporte?.nombre || "-"}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Reportado por:</Text>
                <Text style={styles.value}>
                  {reporteUsuario ? `${reporteUsuario.nombres} ${reporteUsuario.apellidos}` : "-"}
                </Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Fecha:</Text>
                <Text style={[styles.value, styles.cyanText]}>
                  {orden.evento?.fecha
                    ? new Date(orden.evento.fecha).toLocaleDateString("es-ES")
                    : "-"}
                </Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Horómetro:</Text>
                <Text style={[styles.value, styles.cyanText]}>{orden.evento?.horometro || "-"}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Importancia:</Text>
                <Text style={[styles.value, styles.cyanText]}>{orden.evento?.importancia || "-"}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Estado:</Text>
                <Text style={[styles.value, getStatusStyle(orden.evento?.estado || '')]}>
                  {orden.evento?.estado || "-"}
                </Text>
              </View>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Descripción:</Text>
              <Text style={[styles.value, styles.cyanText]}>{orden.evento?.descripcion || "-"}</Text>
            </View>
          </View>

          {/* Programación de OT */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Programación de OT</Text>
            <View style={styles.grid}>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Fecha Inicio:</Text>
                <Text style={[styles.value, styles.cyanText]}>
                  {orden.ordenTrabajo.fecha_inicio ? new Date(orden.ordenTrabajo.fecha_inicio).toLocaleDateString('es-ES') : '-'}
                </Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Fecha Compra recursos:</Text>
                <Text style={[styles.value, styles.cyanText]}>
                  {orden.ordenTrabajo.fecha_compra ? new Date(orden.ordenTrabajo.fecha_compra).toLocaleDateString('es-ES') : '-'}
                </Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Fecha Fin:</Text>
                <Text style={[styles.value, styles.cyanText]}>
                  {orden.ordenTrabajo.fecha_fin ? new Date(orden.ordenTrabajo.fecha_fin).toLocaleDateString('es-ES') : '-'}
                </Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Ubicación:</Text>
                <Text style={[styles.value, styles.cyanText]}>{orden.ordenTrabajo.ubicacion || '-'}</Text>
              </View>
              <View style={styles.gridItem}>
                <Text style={styles.label}>Horómetro:</Text>
                <Text style={[styles.value, styles.cyanText]}>{orden.ordenTrabajo.horometro || '-'}</Text>
              </View>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Descripción:</Text>
              <Text style={[styles.value, styles.cyanText]}>{orden.ordenTrabajo.descripcion || '-'}</Text>
            </View>
          </View>

          {/* Actividades por personal */}
          {orden.personal && orden.personal.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Actividades por Personal</Text>
              {orden.personal.map((personal, index) => {
                const empleado = empleados?.find(e => e.id === personal.personal_id);
                if (!empleado) return null;

                const actividades = orden.actividades.filter(a => a.personal_id === personal.personal_id);

                return (
                  <View key={index} style={{ marginBottom: 10 }}>
                    <Text style={styles.sectionTitle}>{`${empleado.nombres} ${empleado.apellidos}`}</Text>
                    <View style={styles.table}>
                      <View style={[styles.tableRow, { backgroundColor: '#F9FAFB' }]}>
                        <View style={[styles.tableCol, { borderRightWidth: 1, borderRightColor: '#E5E7EB' }]}>
                          <Text style={[styles.tableCell, { fontWeight: 'bold' }]}>Descripción</Text>
                        </View>
                        <View style={[styles.tableCol, { borderRightWidth: 1, borderRightColor: '#E5E7EB' }]}>
                          <Text style={[styles.tableCell, { fontWeight: 'bold' }]}>Inicio</Text>
                        </View>
                        <View style={[styles.tableCol, { borderRightWidth: 1, borderRightColor: '#E5E7EB' }]}>
                          <Text style={[styles.tableCell, { fontWeight: 'bold' }]}>Fin</Text>
                        </View>
                        <View style={[styles.tableCol, { borderRightWidth: 0 }]}>
                          <Text style={[styles.tableCell, { fontWeight: 'bold' }]}>Estado</Text>
                        </View>
                      </View>
                      {actividades.map((actividad, actIndex) => {
                        const isLastRow = actIndex === actividades.length - 1;
                        return (
                          <View key={actIndex} style={[
                            styles.tableRow,
                            isLastRow ? { borderBottomWidth: 0 } : {}
                          ]}>
                            <View style={[styles.tableCol, { borderRightWidth: 1, borderRightColor: '#E5E7EB' }]}>
                              <Text style={styles.tableCell}>{actividad.descripcion}</Text>
                            </View>
                            <View style={[styles.tableCol, { borderRightWidth: 1, borderRightColor: '#E5E7EB' }]}>
                              <Text style={styles.tableCell}>
                                {formatDateForInput(actividad.fecha_inicio || '')} {actividad.hora_inicio || ''}
                              </Text>
                            </View>
                            <View style={[styles.tableCol, { borderRightWidth: 1, borderRightColor: '#E5E7EB' }]}>
                              <Text style={styles.tableCell}>
                                {formatDateForInput(actividad.fecha_fin || '')} {actividad.hora_fin || ''}
                              </Text>
                            </View>
                            <View style={[styles.tableCol, { borderRightWidth: 0 }]}>
                              <Text style={[styles.tableCell, styles.statusBadge, getStatusStyle(actividad.estado)]}>
                                {actividad.estado}
                              </Text>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* Sección de Informe */}
          {informe && (
            <View style={[styles.section, { backgroundColor: '#EFF6FF', padding: 0 }]} wrap={false}>
              <View style={[styles.informeHeader]}>
                <View style={styles.informeHeaderLeft}>
                  <Text style={styles.informeTitle}>Informe</Text>
                  <Text style={styles.informeSubtitle}>Reporte técnico</Text>
                </View>
                <View style={styles.informeHeaderRight}>
                  <Text style={styles.informeCode}>{informe.codigo}</Text>
                </View>
              </View>
              
              <View style={{ padding: 12 }}>
                {/* Información principal */}
                <View style={[styles.grid, { marginBottom: 12 }]}>
                  {informe.fecha && (
                    <View style={[styles.gridItem, { width: '23%' }]}>
                      <Text style={styles.label}>Fecha</Text>
                      <Text style={styles.value}>
                        {informe.fecha ? new Date(informe.fecha).toLocaleDateString('es-ES') : '-'}
                      </Text>
                    </View>
                  )}
                  
                  <View style={[styles.gridItem, { width: '23%' }]}>
                    <Text style={styles.label}>Horómetro</Text>
                    <Text style={styles.value}>
                      {informe.horometro ? `${informe.horometro} hrs` : '0 hrs'}
                    </Text>
                  </View>

                  {informe.usuario_id && (
                    <View style={[styles.gridItem, { width: '23%' }]}>
                      <Text style={styles.label}>Reportado por</Text>
                      <Text style={styles.value}>
                        {informeUsuario ? `${informeUsuario.nombres} ${informeUsuario.apellidos}` : informe.usuario_id}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Descripción */}
                {informe.descripcion && (
                  <View style={[styles.section, { margin: 0, marginBottom: 12, backgroundColor: '#FFFFFF' }]}>
                    <Text style={styles.label}>Descripción</Text>
                    <Text style={styles.value}>{informe.descripcion}</Text>
                  </View>
                )}

                {/* Actividades */}
                {informe.informe_actividad && informe.informe_actividad.length > 0 && (
                  <View style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={styles.sectionTitle}>Actividades realizadas</Text>
                      <View style={{ backgroundColor: '#F3F4F6', padding: 4, borderRadius: 4 }}>
                        <Text style={[styles.value, { fontSize: 9 }]}>{informe.informe_actividad.length}</Text>
                      </View>
                    </View>
                    {informe.informe_actividad.map((actividad, index) => (
                      <View key={actividad.id} style={[styles.section, { margin: 0, marginBottom: 4, backgroundColor: '#FFFFFF' }]}>
                        <Text style={styles.value}>
                          <Text style={styles.cyanText}>{index + 1}.</Text> {actividad.descripcion}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Archivos */}
                {informe.informe_archivo && informe.informe_archivo.length > 0 && (
                  <View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <Text style={styles.sectionTitle}>Archivos / Imágenes</Text>
                      <View style={{ backgroundColor: '#F3F4F6', padding: 4, borderRadius: 4 }}>
                        <Text style={[styles.value, { fontSize: 9 }]}>{informe.informe_archivo.length}</Text>
                      </View>
                    </View>
                    {informe.informe_archivo.map((archivo, index) => (
                      <View key={index} style={styles.informeFile}>
                        
                        {archivo.url && (
                          <Image
                            src={archivo.url}
                            style={styles.fileImage}
                          />
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Recursos */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recursos para la OT</Text>
            <View style={styles.table}>
              <View style={styles.tableRow}>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>Recurso</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>Cantidad</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>Tipo</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>Cant. Usada</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>Cant. Devolución</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={styles.tableCell}>Estado RQ</Text>
                </View>
              </View>
              {orden.recursos.map((recursoOT, index) => {
                const recursoInfo = recursos.find(r => r.id === recursoOT.recurso_id);
                if (!recursoInfo) return null;

                return (
                  <View key={index} style={styles.tableRow}>
                    <View style={styles.tableCol}>
                      <Text style={styles.tableCell}>
                        {recursoInfo.nombre}
                        <Text style={styles.grayText}> ({recursoInfo.codigo})</Text>
                      </Text>
                    </View>
                    <View style={styles.tableCol}>
                      <Text style={styles.tableCell}>{recursoOT.cantidad}</Text>
                    </View>
                    <View style={styles.tableCol}>
                      <Text style={styles.tableCell}>{recursoOT.tipo === 'consumo' ? 'Consumo' : 'Préstamo'}</Text>
                    </View>
                    <View style={styles.tableCol}>
                      <Text style={styles.tableCell}>{recursoOT.cantidad_recepcion || 0}</Text>
                    </View>
                    <View style={styles.tableCol}>
                      <Text style={styles.tableCell}>
                        {recursoOT.tipo === 'prestamo' ? recursoOT.cantidad : recursoOT.cantidad - (recursoOT.cantidad_recepcion || 0)}
                      </Text>
                    </View>
                    <View style={styles.tableCol}>
                      <Text style={[styles.tableCell, styles.statusBadge, getStatusStyle(recursoOT.estado)]}>
                        {recursoOT.estado}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Observaciones finales */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Observaciones finales</Text>
            <Text style={[styles.value, styles.cyanText]}>{orden.ordenTrabajo.observacion_final || 'Sin observaciones'}</Text>
          </View>

          {/* Archivos adjuntos */}
          {orden.archivos && orden.archivos.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Archivos Adjuntos</Text>
              <View style={styles.grid}>
                {orden.archivos.map((archivo, index) => (
                  <View key={index} style={styles.gridItem}>
                    <Text style={styles.value}>
                      {archivo.url ? archivo.url.split('-').pop() : 'Sin URL'} ({archivo.tipo})
                    </Text>
                    {archivo.tipo.startsWith('image/') && archivo.url && (
                      <Image
                        src={archivo.url}
                        style={styles.fileImage}
                      />
                    )}
                  </View>
                ))}
              </View>
            </View>
          )}
        </Page>
      </Document>
    </PDFViewer>
  );
};

export default OrdenTrabajoPDF; 