interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
  message?: string;
}

// Funciones de utilidad comunes
export const formatDate = (date: Date): string => {
  return new Intl.DateTimeFormat("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
};

export const classNames = (...classes: string[]): string => {
  return classes.filter(Boolean).join(" ");
};

// Función para manejar errores de API
export const handleApiError = (error: ApiError): string => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  return error.message || "Ha ocurrido un error inesperado";
};
