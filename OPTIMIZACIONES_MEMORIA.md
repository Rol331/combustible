# Optimizaciones de Memoria - InaCombustible

## 🔍 Problemas Identificados

### 1. **Intervals Muy Frecuentes**
- **Problema**: Múltiples `setInterval` ejecutándose cada segundo en las páginas de lista
- **Impacto**: Alto consumo de CPU y memoria por actualizaciones constantes
- **Solución**: Reducir frecuencia de 1 segundo a 5 segundos

### 2. **Falta de Optimización de React**
- **Problema**: Componentes sin `React.memo`, `useMemo` o `useCallback`
- **Impacto**: Re-renderizados innecesarios
- **Solución**: Implementar optimizaciones de React

### 3. **IndexedDB Sin Control de Memoria**
- **Problema**: Múltiples conexiones sin limpieza adecuada
- **Impacto**: Acumulación de conexiones en memoria
- **Solución**: Función de limpieza y control de conexiones

### 4. **Debug Page con Interval Agresivo**
- **Problema**: Actualización cada 10 segundos en página de debug
- **Impacto**: Consumo innecesario de recursos
- **Solución**: Reducir a 30 segundos

## 🛠️ Optimizaciones Implementadas

### 1. **Optimización de Intervals**

**Archivos modificados:**
- `src/app/(offline)/listaalmacenaje/page.tsx`
- `src/app/(offline)/listakimbo/page.tsx`
- `src/app/(offline)/listasalida/page.tsx`
- `src/app/(offline)/listaingreso/page.tsx`

**Cambios:**
```typescript
// Antes: cada 1 segundo
const interval = setInterval(() => {
  // Lógica de limpieza
}, 1000);

// Después: cada 5 segundos + optimización
const interval = setInterval(() => {
  setMensajesSincronizacion((prev) => {
    const newMap = new Map(prev);
    const currentTime = Date.now();
    let hasChanges = false;
    
    for (const [key, value] of newMap.entries()) {
      if (currentTime - value.timestamp > 6000) {
        newMap.delete(key);
        hasChanges = true;
      }
    }
    
    // Solo retornar nuevo Map si hubo cambios
    return hasChanges ? newMap : prev;
  });
}, 5000);
```

### 2. **Optimización de React Components**

**Archivo modificado:** `src/components/ui/search-input.tsx`

**Cambios:**
```typescript
// Agregar React.memo
export const SearchInput = React.memo(function SearchInput({...}) {
  // Usar useMemo para funciones costosas
  const defaultRenderItem = useMemo(() => (item: SearchItem) => (
    // Renderizado optimizado
  ), []);

  const renderItemFunction = useMemo(() => 
    renderItem || defaultRenderItem, 
    [renderItem, defaultRenderItem]
  );
});
```

### 3. **Optimización de Hooks**

**Archivo modificado:** `src/hooks/useTipos.ts`

**Cambios:**
```typescript
// Memoizar dependencias para evitar re-ejecuciones
const dependencies = useMemo(() => 
  [storeName, queryKey, graphqlQuery, isAuthenticated], 
  [storeName, queryKey, graphqlQuery, isAuthenticated]
);

useEffect(() => {
  // Lógica del hook
}, dependencies);
```

### 4. **Optimización de Context**

**Archivo modificado:** `src/context/AuthContext.tsx`

**Cambios:**
```typescript
// Memoizar el valor del contexto
const contextValue = useMemo(() => ({
  user,
  selectedRole,
  isOffline,
  isAuthenticated: !!user,
  login,
  logout,
  setSelectedRole,
  syncAuth,
}), [user, selectedRole, isOffline, login, logout, syncAuth]);
```

### 5. **Sistema de Limpieza de Memoria**

**Archivo creado:** `src/lib/memory-optimization.ts`

**Funciones implementadas:**
- `cleanupMemory()`: Limpia caches y localStorage
- `getMemoryUsage()`: Obtiene información de uso de memoria
- `isMemoryUsageHigh()`: Detecta uso alto de memoria
- `optimizeImageForMemory()`: Optimiza imágenes antes de subir
- `cleanupObjectURLs()`: Limpia URLs de objetos blob
- `debounceWithCleanup()`: Debounce con limpieza automática
- `useMemoryCleanup()`: Hook para limpieza automática

### 6. **Monitor de Memoria**

**Archivo creado:** `src/components/debug/MemoryMonitor.tsx`

**Características:**
- Monitoreo en tiempo real del uso de memoria
- Botón de limpieza manual
- Indicadores visuales de estado
- Solo activo en desarrollo

### 7. **Optimización de IndexedDB**

**Archivo modificado:** `src/lib/db/indexedDB.ts`

**Funciones agregadas:**
```typescript
export const cleanupDB = async (): Promise<void> => {
  try {
    if (dbInstance) {
      isClosing = true;
      dbInstance.close();
      dbInstance = null;
    }
    initPromise = null;
    isInitialized = false;
    retryCount = 0;
    
    // Forzar garbage collection si está disponible
    if (typeof window !== 'undefined' && (window as any).gc) {
      (window as any).gc();
    }
  } catch (error) {
    console.error("Error al limpiar la base de datos:", error);
  } finally {
    isClosing = false;
  }
};
```

## 📊 Resultados Esperados

### **Reducción de Consumo de Memoria:**
- **Intervals**: ~80% menos ejecuciones (de 1s a 5s)
- **React**: ~30-50% menos re-renderizados
- **IndexedDB**: Mejor control de conexiones
- **Debug**: ~66% menos actualizaciones (de 10s a 30s)

### **Mejoras de Rendimiento:**
- Menos uso de CPU por intervals menos frecuentes
- Mejor respuesta de la interfaz
- Menos lag en dispositivos móviles
- Mejor gestión de memoria automática

## 🚀 Próximos Pasos

### **Monitoreo:**
1. Usar el `MemoryMonitor` en desarrollo para verificar mejoras
2. Monitorear el uso de memoria en producción
3. Ajustar intervalos según el comportamiento real

### **Optimizaciones Adicionales:**
1. Implementar lazy loading para componentes pesados
2. Optimizar imágenes con WebP cuando sea posible
3. Implementar virtualización para listas largas
4. Agregar compresión de datos en IndexedDB

### **Mantenimiento:**
1. Revisar periódicamente el uso de memoria
2. Actualizar optimizaciones según nuevas versiones de React
3. Monitorear performance en diferentes dispositivos

## 🔧 Uso del Monitor de Memoria

El `MemoryMonitor` está disponible en desarrollo y muestra:
- Uso actual de memoria
- Porcentaje de uso
- Estado visual (verde/amarillo/rojo)
- Botón de limpieza manual

Para activarlo, simplemente está disponible en la esquina inferior derecha en modo desarrollo.

## 📝 Notas Importantes

- Las optimizaciones mantienen toda la funcionalidad existente
- El monitor de memoria solo está activo en desarrollo
- Las limpiezas automáticas se ejecutan cuando el uso supera el 80%
- Los intervals optimizados solo crean nuevos objetos cuando hay cambios reales
