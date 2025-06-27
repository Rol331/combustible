// Tipos básicos de la aplicación
export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// Tipos para las respuestas de la API
export interface ApiResponse<T> {
  data: T;
  message?: string;
  error?: string;
}

export * from './user';
export * from './response'; 