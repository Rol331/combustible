"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { authService } from "@/services/authService";
import {
  EnvelopeIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  DevicePhoneMobileIcon,
} from "@heroicons/react/24/outline";
import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/button";

interface ValidationErrors {
  email?: string;
  password?: string;
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>(
    {}
  );
  const router = useRouter();
  const auth = useAuth();

  const validateForm = (): boolean => {
    const errors: ValidationErrors = {};

    if (!password) {
      errors.password = "La contraseña es requerida";
    } else if (password.length < 6) {
      errors.password = "La contraseña debe tener al menos 6 caracteres";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      if (!authService) {
        throw new Error("El servicio de autenticación no está disponible");
      }
      const response = await authService.login(email, password);
      const userData = {
        id: response.id,
        name: response.nombresA,
        email: response.usuario,
        role: response.role.nombre,
      };

      await auth.login(response.token, userData);
      // router.push("/select-role");
      router.push("/panel");
    } catch (err) {
      console.error("Error en login:", err);
      setError(err instanceof Error ? err.message : "Error al iniciar sesión");
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-gray-900 bg-opacity-95 z-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-red-500 mx-auto"></div>
          <p className="mt-4 text-gray-300 text-lg">Iniciando sesión...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center p-8 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,0,0,0.1),transparent_50%)]"></div>
      <div className="absolute top-0 left-0 w-full h-full bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.02%22%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2230%22%20r%3D%221%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-30"></div>

      <div className="w-full max-w-md space-y-8 relative z-10">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center mb-8">
            <Image
              src="/assets/images/brand-logos/logo_velimaq.png"
              width={100}
              height={100}
              className="w-64 filter brightness-0 invert"
              priority
              alt="Velimaq Logo"
              sizes="(max-width: 768px) 100vw, 320px"
              quality={100}
            />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight">
            Iniciar sesión
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Ingresa tus credenciales para acceder a tu cuenta
          </p>
        </div>

        <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700/50 rounded-2xl p-8 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-900/50 border border-red-500/30 text-red-300 px-4 py-3 rounded-lg text-sm animate-fade-in backdrop-blur-sm">
                {error}
              </div>
            )}

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-300 mb-2"
                >
                  Usuario
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <EnvelopeIcon className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    id="email"
                    type="text"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setValidationErrors({
                        ...validationErrors,
                        email: undefined,
                      });
                    }}
                    className={`block w-full text-white bg-gray-700/50 border ${
                      validationErrors.email
                        ? "border-red-500/50"
                        : "border-gray-600/50"
                    } text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-transparent transition-all duration-200 rounded-lg pl-10 pr-3 py-3 backdrop-blur-sm placeholder-gray-400`}
                    placeholder="Ingrese su usuario"
                  />
                </div>
                {validationErrors.email && (
                  <p className="mt-1 text-sm text-red-400">
                    {validationErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-300 mb-2"
                >
                  Contraseña
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <LockClosedIcon className="h-5 w-5 text-gray-500" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setValidationErrors({
                        ...validationErrors,
                        password: undefined,
                      });
                    }}
                    className={`block w-full pl-10 pr-10 py-3 text-white bg-gray-700/50 border ${
                      validationErrors.password
                        ? "border-red-500/50"
                        : "border-gray-600/50"
                    } text-sm focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-transparent transition-all duration-200 rounded-lg backdrop-blur-sm placeholder-gray-400`}
                    placeholder="••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {showPassword ? (
                      <EyeSlashIcon className="h-5 w-5 text-gray-400 hover:text-red-400 transition-colors" />
                    ) : (
                      <EyeIcon className="h-5 w-5 text-gray-400 hover:text-red-400 transition-colors" />
                    )}
                  </button>
                </div>
                {validationErrors.password && (
                  <p className="mt-1 text-sm text-red-400">
                    {validationErrors.password}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    className="h-4 w-4 text-red-500 focus:ring-red-500 border-gray-600 rounded bg-gray-700/50 transition-colors"
                  />
                  <label
                    htmlFor="remember-me"
                    className="ml-2 block text-sm text-gray-300"
                  >
                    Recordarme
                  </label>
                </div>
                <a
                  href="/forgot-password"
                  className="text-sm font-medium text-red-400 hover:text-red-300 transition-colors"
                >
                  ¿Olvidaste tu contraseña?
                </a>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex cursor-pointer justify-center py-3 px-4 border border-transparent rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-[1.02]"
            >
              Iniciar sesión
            </button>

            <div className="flex justify-end">
              <Link href="/panel">
                <Button
                  variant="secondary"
                  outline
                  className="bg-gray-700/50 border-gray-600/50 text-gray-300 hover:bg-gray-600/50 hover:text-white backdrop-blur-sm"
                >
                  <DevicePhoneMobileIcon
                    strokeWidth={2}
                    className="w-4 h-4 mr-2"
                  />
                  Version Offline
                </Button>
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
