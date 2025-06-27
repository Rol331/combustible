// Constantes de la aplicación
export const APP_NAME = 'Velimac';

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  DASHBOARD: '/home',
  PROVEEDOR: '/proveedor',
} as const;

export const AUTH_STORAGE_KEY = 'velimac_auth_token';

export const ERROR_MESSAGES = {
  REQUIRED_FIELD: 'Este campo es requerido',
  INVALID_EMAIL: 'Por favor, ingrese un email válido',
  INVALID_PASSWORD: 'La contraseña debe tener al menos 6 caracteres',
  SERVER_ERROR: 'Ha ocurrido un error en el servidor',
} as const; 