'use client';

import { Document, Page, Text, View, StyleSheet, PDFViewer, Image } from '@react-pdf/renderer';
import { ReporteMaquinariaCompletoInput } from '@/types/reporte-predictivo.types';
import { useSistemaMaquinarias } from '@/hooks/useTipos';
import { useMaquinaria } from '@/hooks/useMaquinaria';

// Estilos para el PDF
const styles = StyleSheet.create({
  page: {
    padding: 20,
    fontSize: 10,
    backgroundColor: '#ffffff',
  },
  header: {
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    width: 150,
    objectFit: 'contain',
  },
  title: {
    fontSize: 12,
    marginBottom: 8,
    textAlign: 'left',
    fontWeight: 400,
  },
  section: {
    margin: 0,
    marginBottom: 8,
    padding: 8,
    border: '1 solid #e5e7eb',
    borderRadius: 6,
    backgroundColor: '#ffffff',
  },
  sectionTable: {
    margin: 0,
    marginBottom: 8,
    backgroundColor: '#ffffff',
  },
  sectionTitle: {
    fontSize: 10,
    marginBottom: 8,
    fontWeight: 'semibold',
    color: '#4b5563',
  },
  row: {
    flexDirection: 'row',
    marginBottom: 4,
    padding: 4,
    borderBottom: '1 solid #e5e7eb',
  },
  label: {
    width: '30%',
    fontWeight: 'semibold',
    color: '#6b7280',
    fontSize: 10,
  },
  value: {
    width: '70%',
    color: '#4b5563',
    fontSize: 10,
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    textAlign: 'center',
    fontSize: 10,
    color: '#9ca3af',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 4,
  },
  imageContainer: {
    width: '100%',
    marginBottom: 8,
    border: '1 solid #e5e7eb',
    borderRadius: 4,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    objectFit: 'cover',
  },
  documentLink: {
    color: '#3b82f6',
    textDecoration: 'underline',
    fontSize: 10,
  },
  sistemaTag: {
    backgroundColor: '#dbeafe',
    padding: '4 8',
    borderRadius: 12,
    fontSize: 10,
  },
  maquinariaInfo: {
    flexDirection: 'row',
    border: '1 solid #e5e7eb',
    borderRadius: 6,
    marginBottom: 12,
  },
  maquinariaSection: {
    flex: 1,
    padding: 8,
  },
  maquinariaIcon: {
    color: '#06b6d4',
    marginRight: 5,
  },
  maquinariaTitle: {
    fontSize: 10,
    fontWeight: 'semibold',
    color: '#4b5563',
    marginBottom: 2,
  },
  maquinariaSubtitle: {
    fontSize: 10,
    color: '#6b7280',
  },
  description: {
    padding: 8,
    border: '1 solid #e5e7eb',
    borderRadius: 6,
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 10,
    color: '#4b5563',
    lineHeight: 1.4,
  },
  filesSection: {
    border: '1 solid #e5e7eb',
    borderRadius: 6,
    padding: 8,
  },
  fileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    borderBottom: '1 solid #e5e7eb',
  },
  fileIcon: {
    marginRight: 5,
    color: '#6b7280',
  },
  fileText: {
    fontSize: 10,
    color: '#4b5563',
  },
  table: {
    display: 'flex',
    width: '100%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  tableRow: {
    flexDirection: 'row',
  },
  tableCol: {
    width: '30%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderLeftWidth: 0,
    borderTopWidth: 0,
    padding: 4,
  },
  tableColSmall: {
    width: '17.5%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderLeftWidth: 0,
    borderTopWidth: 0,
    padding: 4,
  },
  tableCell: {
    fontSize: 10,
  },
  singleLine: {
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    maxWidth: '100%',
  },
  tableHeader: {
    backgroundColor: '#f3f4f6',
    fontWeight: 'semibold',
  },
  tableHeaderCell: {
    fontSize: 10,
    fontWeight: 'semibold',
    color: '#4b5563',
  },
});

interface SistemaMaquinaria {
  id?: string;
  sistema_maquinaria_id: string | { id: string; nombre: string };
  descripcion?: string;
}

interface Archivo {
  id?: string;
  url?: string;
  tipo?: 'imagen' | 'documento';
  file?: Promise<{
    filename: string;
    mimetype: string;
    encoding: string;
    createReadStream: () => NodeJS.ReadableStream;
  }> | null;
}

interface ReportePDFProps {
  reporte: ReporteMaquinariaCompletoInput;
}

export const ReportePDF = ({ reporte }: ReportePDFProps) => {
  const { data: sistemaMaquinarias } = useSistemaMaquinarias();
  const { maquinarias } = useMaquinaria();

  const getSistemaNombre = (sistemaId: string) => {
    const sistema = sistemaMaquinarias?.find(s => s.id === sistemaId);
    return sistema?.nombre || sistemaId;
  };

  const selectedMaquinaria = maquinarias.find((m) => m.id === (typeof reporte.maquinaria_id === 'string' ? reporte.maquinaria_id : reporte.maquinaria_id.id));

  return (
    <PDFViewer style={{ 
      width: '100%', 
      height: '70vh',
      border: 'none',
      overflow: 'hidden'
    }}>
      <Document>
        <Page size="A4" style={styles.page}>
          {/* Encabezado */}
          <View style={styles.header}>
            <Text style={styles.title}>REPORTE PREDICTIVO - {reporte.codigo}</Text>
            <View>
              {/* eslint-disable-next-line jsx-a11y/alt-text */}
              <Image src="/assets/images/brand-logos/logo_velimaq.png" style={styles.logo} />
            </View>
          </View>

          {/* Información de la Maquinaria */}
          <View style={styles.maquinariaInfo}>
            <View style={styles.maquinariaSection}>
              <Text style={styles.maquinariaTitle}>
                {selectedMaquinaria?.nombre}
              </Text>
              <Text style={styles.maquinariaSubtitle}>
                Código: {selectedMaquinaria?.codigo || '-'} | 
                Placa: {selectedMaquinaria?.placa || '-'} | 
                Obra: {typeof selectedMaquinaria?.obra_id === 'string' ? '-' : selectedMaquinaria?.obra_id?.nombre || '-'} |
                Tipo Combustible: { typeof selectedMaquinaria?.tipo_combustible_id === 'string' ? '-' : selectedMaquinaria?.tipo_combustible_id?.nombre || '-'}
              </Text>
            </View>
            <View style={styles.maquinariaSection}>
              <Text style={styles.maquinariaTitle}>Operador</Text>
              <Text style={styles.maquinariaSubtitle}>
                {selectedMaquinaria?.empleado_asignado ? (
                  <>
                    {selectedMaquinaria.empleado_asignado.nombres} {selectedMaquinaria.empleado_asignado.apellidos} | 
                    DNI: {selectedMaquinaria.empleado_asignado.dni} | 
                    Fecha Asignación: {new Date(selectedMaquinaria.empleado_asignado.fecha_asignacion).toLocaleDateString("es-ES")}
                  </>
                ) : (
                  'No asignado'
                )}
              </Text>
            </View>
          </View>

          {/* Datos del Reporte */}
          <Text style={styles.sectionTitle}>Datos del Reporte</Text>
          <View style={styles.sectionTable}>
            <View style={styles.table}>
              {/* Fila de títulos */}
              <View style={[styles.tableRow, styles.tableHeader]}>
                <View style={styles.tableCol}>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Tipo de Reporte</Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Operador</Text>
                </View>
                <View style={styles.tableColSmall}>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Importancia</Text>
                </View>
                <View style={styles.tableColSmall}>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Horómetro</Text>
                </View>
                <View style={styles.tableColSmall}>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Fecha</Text>
                </View>
                <View style={styles.tableColSmall}>
                  <Text style={[styles.tableCell, styles.tableHeaderCell]}>Estado</Text>
                </View>
              </View>
              {/* Fila de valores */}
              <View style={styles.tableRow}>
                <View style={styles.tableCol}>
                  <Text style={[styles.tableCell, styles.value, styles.singleLine]}>
                    {typeof reporte.reporte_tipo_id === 'string' ? '-' : reporte.reporte_tipo_id.nombre}
                  </Text>
                </View>
                <View style={styles.tableCol}>
                  <Text style={[styles.tableCell, styles.value, styles.singleLine]}>
                    {typeof reporte.usuario_id === 'string' ? '-' : `${reporte.usuario_id.nombres} ${reporte.usuario_id.apellidos}`}
                  </Text>
                </View>
                <View style={styles.tableColSmall}>
                  <Text style={[styles.tableCell, styles.value]}>{reporte.importancia}</Text>
                </View>
                <View style={styles.tableColSmall}>
                  <Text style={[styles.tableCell, styles.value]}>{reporte.horometro}</Text>
                </View>
                <View style={styles.tableColSmall}>
                  <Text style={[styles.tableCell, styles.value]}>
                    {reporte.fecha ? new Date(reporte.fecha).toLocaleDateString('es-ES') : '-'}
                  </Text>
                </View>
                <View style={styles.tableColSmall}>
                  <Text style={[styles.tableCell, styles.value]}>{reporte.estado}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Sistemas de Maquinaria */}
          <Text style={styles.sectionTitle}>Sistemas de Maquinaria</Text>
          {reporte.sistemas_maquinaria && reporte.sistemas_maquinaria.length > 0 && (
            <View style={styles.section}>
              <View style={styles.grid}>
                {reporte.sistemas_maquinaria.map((sistema: SistemaMaquinaria) => (
                  <Text key={sistema.id || (typeof sistema.sistema_maquinaria_id === 'string' ? sistema.sistema_maquinaria_id : sistema.sistema_maquinaria_id.id)} style={styles.sistemaTag}>
                    {getSistemaNombre(typeof sistema.sistema_maquinaria_id === 'string' ? sistema.sistema_maquinaria_id : sistema.sistema_maquinaria_id.id)}
                    {sistema.descripcion && ` - ${sistema.descripcion}`}
                  </Text>
                ))}
              </View>
            </View>
          )}

          {/* Descripción */}
          <View style={styles.description}>
            <Text style={styles.sectionTitle}>Descripción</Text>
            <Text style={styles.descriptionText}>{reporte.descripcion}</Text>
          </View>

          {/* Archivos Adjuntos */}
          {reporte.archivos && reporte.archivos.length > 0 && (
            <View style={styles.filesSection}>
              <Text style={styles.sectionTitle}>Imágenes</Text>
              <View style={styles.grid}>
                {reporte.archivos
                  .filter((archivo: Archivo) => archivo.tipo === 'imagen' && archivo.url)
                  .map((archivo: Archivo) => (
                    <View key={archivo.id} style={styles.imageContainer}>
                      <View>
                        {/* eslint-disable-next-line jsx-a11y/alt-text */}
                        <Image src={archivo.url} style={styles.image} />
                      </View>
                    </View>
                  ))}
              </View>
            </View>
          )}

          {/* Pie de página */}
          <Text style={styles.footer}>
            Generado el {new Date().toLocaleDateString('es-ES')} - Velimaq
          </Text>
        </Page>
      </Document>
    </PDFViewer>
  );
}; 