import { z } from "zod";

export const empleadoInputSchema = z.object({
  dni: z.string().min(8, "El DNI debe tener al menos 8 caracteres"),
  nombres: z.string().min(2, "Los nombres deben tener al menos 2 caracteres"),
  apellidos: z.string().min(2, "Los apellidos deben tener al menos 2 caracteres"),
  telefono: z.string().min(6, "El teléfono debe tener al menos 6 caracteres"),
  contacto: z.string().min(2, "El contacto debe tener al menos 2 caracteres"),
  telefono_secundario: z.string().min(6, "El teléfono secundario debe tener al menos 6 caracteres"),
  cargo_id: z.string().min(1, "Debe seleccionar un cargo"),
  estado: z.boolean(),
});

export type EmpleadoInputSchema = z.infer<typeof empleadoInputSchema>;

export const empleadoErrorMessages = {
  invalidInput: "Los datos ingresados no son válidos",
  unknownError: "Ha ocurrido un error desconocido",
}; 