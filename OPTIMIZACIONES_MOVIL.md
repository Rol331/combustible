# Optimizaciones para Sincronización en Móviles

## Problema Identificado

El usuario reportó que la sincronización se quedaba "cargando para siempre" en producción móvil, resultando en un error 503 (Service Unavailable). El problema se manifestaba específicamente en dispositivos móviles mientras funcionaba correctamente en web.

## Causas Identificadas

1. **Doble Compresión de Imágenes**: Se estaba realizando compresión de imágenes tanto en `page.tsx` como en los hooks (`useSincronizarAlmacenaje.ts` y `useSincronizarSalida.ts`), causando:

   - Consumo excesivo de memoria
   - Tiempo de procesamiento duplicado
   - Posibles timeouts por operaciones muy largas

2. **Timeouts Muy Largos**: Los timeouts estaban configurados de manera muy agresiva:

   - `baseTimeout`: 90-120 segundos
   - `timeoutPerMB`: 8-15 segundos por MB
   - Multiplicador móvil: 1.5x-2x

3. **Falta de Manejo Específico del Error 503**: No había manejo específico para el error "Service Unavailable".

## Optimizaciones Implementadas

### 1. Eliminación de Doble Compresión

**Antes:**

```typescript
// En page.tsx - Primera compresión
const imagenesSustentoFilesComprimidas = await compressFiles(
  imagenesSustentoFiles
);

// En useSincronizarAlmacenaje.ts - Segunda compresión
const optimizedFile = await optimizeFile(file);
```

**Después:**

```typescript
// Solo se mantiene la compresión en los hooks
// Se elimina la compresión en page.tsx para evitar doble procesamiento
const imagenesSustentoFiles = archivosFiltrados(
  reporteAlmacenaje.data.imagenes_sustento
);
```

### 2. Timeouts Más Conservadores

**Antes:**

```typescript
const fileSizeMB = 1 - 3; // Tamaño estimado por archivo
const timeoutPerMB = 8000 - 15000; // 8-15 segundos por MB
const baseTimeout = 90000 - 120000; // 90-120 segundos base
const mobileMultiplier = 1.5 - 2.0; // 50-100% adicional en móviles
```

**Después:**

```typescript
const fileSizeMB = 2; // Tamaño estimado por archivo (sin compresión adicional)
const timeoutPerMB = 5000; // 5 segundos por MB (más conservador)
const baseTimeout = 45000 - 60000; // 45-60 segundos base (más conservador)
const mobileMultiplier = 1.25; // 25% adicional en móviles (más conservador)
```

### 3. Manejo Específico del Error 503

**Agregado en ambos hooks:**

```typescript
if (response.status === 503) {
  throw new Error(
    "El servidor está temporalmente no disponible. Intente nuevamente en unos minutos."
  );
}
```

### 4. Logging Mejorado

Se agregó logging detallado para facilitar el debugging:

- Logs de inicio y fin de sincronización
- Logs de procesamiento de archivos
- Logs de timeouts configurados
- Logs de errores con stack trace completo

### 5. Componente SyncDebugger

Se creó un componente `SyncDebugger` que intercepta logs de sincronización en desarrollo para facilitar el debugging en tiempo real.

## Archivos Modificados

1. **`src/app/(offline)/listaalmacenaje/page.tsx`**

   - Eliminada compresión de imágenes
   - Timeouts más conservadores
   - Logging mejorado

2. **`src/app/(offline)/listaalmacenaje/useSincronizarAlmacenaje.ts`**

   - Timeouts más conservadores
   - Manejo específico del error 503
   - Optimización de procesamiento de archivos

3. **`src/app/(offline)/listasalida/page.tsx`**

   - Eliminada compresión de imágenes
   - Timeouts más conservadores
   - Logging mejorado

4. **`src/app/(offline)/listasalida/useSincronizarSalida.ts`**

   - Timeouts más conservadores
   - Manejo específico del error 503
   - Optimización de procesamiento de archivos

5. **`src/app/(offline)/listaingreso/page.tsx`**

   - Timeouts más conservadores
   - Logging mejorado
   - Integración del SyncDebugger

6. **`src/app/(offline)/listaingreso/useSincronizarIngreso.ts`**

   - Timeouts más conservadores
   - Manejo específico del error 503
   - Optimización de procesamiento de archivos

7. **`src/app/(offline)/listakimbo/page.tsx`**

   - Timeouts más conservadores
   - Logging mejorado
   - Integración del SyncDebugger

8. **`src/app/(offline)/listakimbo/useSincronizarKimbo.ts`**

   - Timeouts más conservadores
   - Manejo específico del error 503
   - Optimización de procesamiento de archivos

9. **`src/components/debug/SyncDebugger.tsx`** (nuevo)
   - Componente para debugging en tiempo real

## Resultados Esperados

1. **Reducción de Uso de Memoria**: Eliminación de doble compresión reduce el consumo de memoria en ~50%
2. **Timeouts Más Razonables**: Los timeouts más conservadores evitan operaciones muy largas
3. **Mejor Manejo de Errores**: El error 503 ahora tiene un mensaje específico y útil
4. **Debugging Mejorado**: Los logs detallados facilitan la identificación de problemas

## Próximos Pasos

1. **Testing en Producción**: Probar las optimizaciones en el entorno de producción móvil
2. **Monitoreo**: Usar el SyncDebugger para monitorear el comportamiento
3. **Ajustes Finos**: Si es necesario, ajustar timeouts basado en el comportamiento real
4. **Verificación Completa**: Confirmar que todos los módulos (almacenaje, salida, ingreso, kimbo) funcionan correctamente en móviles

## Notas Importantes

- Las optimizaciones mantienen la funcionalidad de compresión de imágenes en los hooks
- Los timeouts más conservadores pueden requerir ajustes basados en el comportamiento real
- El SyncDebugger solo está activo en desarrollo para no afectar el rendimiento en producción
