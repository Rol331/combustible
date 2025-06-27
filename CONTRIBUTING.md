# Guía de Contribución y Estructura del Proyecto

## Estructura de Directorios

El proyecto sigue una estructura organizada para mantener el código limpio y escalable. A continuación, se detalla la estructura recomendada y dónde colocar cada tipo de archivo:

```
src/
├── app/                 # Rutas y páginas de Next.js
│   └── [rutas]/        # Páginas y rutas de la aplicación
│
├── components/         # Componentes React
│   ├── common/        # Componentes básicos reutilizables
│   │   └── PrivateRoute.tsx
│   ├── features/      # Componentes específicos de características
│   ├── layout/        # Componentes de layout
│   ├── providers/     # Providers de React
│   └── ui/           # Componentes de UI básicos (botones, inputs, etc.)
│
├── context/          # Contextos de React
│   └── [nombre-contexto]/
│
├── lib/              # Utilidades y helpers
│   └── utils/
│
├── services/         # Servicios y llamadas a API
│   ├── api/         # Configuración de API
│   └── auth/        # Servicios de autenticación
│
├── store/           # Estado global
│   └── [nombre-store]/
│
├── styles/          # Estilos globales
│   └── globals.css
│
└── types/           # Definiciones de TypeScript
    ├── api/         # Tipos relacionados con la API
    │   └── response.ts
    ├── models/      # Tipos de modelos de datos
    │   └── user.ts
    ├── common/      # Tipos comunes
    └── index.ts     # Exportaciones de tipos
```

## Guías para Colocar Archivos

### Componentes (`src/components/`)
- **common/**: Componentes básicos reutilizables en toda la aplicación
  - Ejemplo: `PrivateRoute.tsx`, `Button.tsx`, `Input.tsx`
- **features/**: Componentes específicos de una característica
  - Ejemplo: `LoginForm.tsx`, `UserProfile.tsx`
- **layout/**: Componentes que definen la estructura de la página
  - Ejemplo: `Header.tsx`, `Footer.tsx`, `Sidebar.tsx`
- **providers/**: Providers de React para manejar estado global
  - Ejemplo: `AuthProvider.tsx`, `ThemeProvider.tsx`
- **ui/**: Componentes de UI básicos
  - Ejemplo: `Button.tsx`, `Input.tsx`, `Card.tsx`

### Servicios (`src/services/`)
- **api/**: Configuración y utilidades de API
  - Ejemplo: `axios.ts`, `apiConfig.ts`
- **auth/**: Servicios relacionados con autenticación
  - Ejemplo: `authService.ts`
- Crear nuevos directorios para otros tipos de servicios según necesidad

### Tipos (`src/types/`)
- **api/**: Tipos relacionados con las respuestas y peticiones de API
  - Ejemplo: `response.ts`, `request.ts`
- **models/**: Tipos de modelos de datos
  - Ejemplo: `user.ts`, `product.ts`
- **common/**: Tipos comunes utilizados en toda la aplicación
  - Ejemplo: `common.ts`
- **index.ts**: Archivo principal que exporta todos los tipos

### Contextos (`src/context/`)
- Crear un directorio para cada contexto
- Ejemplo: `AuthContext/`, `ThemeContext/`

### Utilidades (`src/lib/`)
- Funciones de utilidad reutilizables
- Helpers y constantes
- Configuraciones

## Convenciones de Nombrado

1. **Componentes**: PascalCase
   - Ejemplo: `UserProfile.tsx`, `LoginForm.tsx`

2. **Utilidades y Servicios**: camelCase
   - Ejemplo: `formatDate.ts`, `authService.ts`

3. **Tipos e Interfaces**: PascalCase
   - Ejemplo: `User.ts`, `ApiResponse.ts`

4. **Archivos de Estilo**: camelCase
   - Ejemplo: `buttonStyles.ts`, `formStyles.ts`

## Mejores Prácticas

1. **Modularización**: Mantener los componentes pequeños y reutilizables
2. **Separación de Responsabilidades**: Cada archivo debe tener una única responsabilidad
3. **Exportaciones**: Usar exportaciones nombradas en lugar de exportaciones por defecto
4. **Tipado**: Mantener un tipado estricto en TypeScript
5. **Documentación**: Comentar funciones y componentes complejos

## Flujo de Trabajo

1. Crear una nueva rama para cada característica
2. Seguir la estructura de directorios establecida
3. Mantener los componentes pequeños y reutilizables
4. Documentar cambios significativos
5. Actualizar los tipos según sea necesario 