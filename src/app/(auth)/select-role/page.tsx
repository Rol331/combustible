// "use client";

// import { useEffect, useState, useCallback } from "react";
// import { useRouter } from "next/navigation";
// import { useAuth } from "@/context/AuthContext";
// import { rolService, UsuarioRol } from "@/services/rolService";
// import { ArrowRightIcon } from "@heroicons/react/24/outline";

// export default function SelectRolePage() {
//   const [roles, setRoles] = useState<UsuarioRol[]>([]);
//   const [isLoading, setIsLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [hasAutoSelected, setHasAutoSelected] = useState(false);
//   const router = useRouter();
//   const { user, setSelectedRole, isAuthenticated } = useAuth();

//   const handleRoleSelect = useCallback(
//     async (rol: UsuarioRol) => {
//       try {
//         await setSelectedRole(rol);
//         window.location.href = "/panel";
//       } catch (err) {
//         console.error("Error al seleccionar rol:", err);
//         setError(
//           err instanceof Error ? err.message : "Error al seleccionar el rol"
//         );
//       }
//     },
//     [setSelectedRole]
//   );

//   useEffect(() => {
//     const loadRoles = async () => {
//       try {
//         if (!isAuthenticated) {
//           router.replace("/login");
//           return;
//         }

//         if (!user?.id) {
//           throw new Error("No hay usuario autenticado");
//         }

//         const rolesData = await rolService.getRolesByUsuario(user.id);
//         setRoles(rolesData || []);

//         // Si solo hay un rol y no se ha seleccionado automáticamente antes
//         if (rolesData?.length === 1 && !hasAutoSelected) {
//           setHasAutoSelected(true);
//           await handleRoleSelect(rolesData[0]);
//         }
//       } catch (err) {
//         console.error("Error al cargar roles:", err);
//         setError(
//           err instanceof Error ? err.message : "Error al cargar los roles"
//         );
//       } finally {
//         setIsLoading(false);
//       }
//     };

//     loadRoles();
//   }, [user?.id, isAuthenticated, router, handleRoleSelect, hasAutoSelected]);

//   if (isLoading) {
//     return (
//       <div className="min-h-screen flex items-center justify-center bg-gray-100">
//         <div className="text-center">
//           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
//           <p className="mt-4 text-gray-600">Cargando roles...</p>
//         </div>
//       </div>
//     );
//   }

//   if (error) {
//     return (
//       <div className="min-h-screen flex items-center justify-center bg-gray-100">
//         <div className="max-w-md w-full space-y-4 p-8 bg-white rounded-lg shadow-lg">
//           <div className="text-center">
//             <h2 className="text-2xl font-bold text-red-600">Error</h2>
//             <p className="mt-2 text-gray-600">{error}</p>
//           </div>
//           <button
//             onClick={() => router.replace("/login")}
//             className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-[var(--text-secondary)] bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
//           >
//             Volver al login
//           </button>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white flex items-center">
//       <div className="max-w-2xl mx-auto px-4 w-full">
//         <div className="text-center mb-12">
//           <h1 className="text-2xl font-bold text-gray-900 mb-4">
//             Selecciona tu rol
//           </h1>
//           <p className="text-sm text-gray-600">
//             Elige el rol con el que deseas acceder al sistema
//           </p>
//         </div>

//         <div className="space-y-3">
//           {roles.map((rol) => (
//             <button
//               key={rol.id}
//               onClick={() => handleRoleSelect(rol)}
//               className="w-full group relative p-4 bg-white rounded-lg hover:bg-indigo-50 transition-all duration-200 border border-gray-100 hover:border-indigo-200 cursor-pointer"
//             >
//               <div className="flex items-center justify-between">
//                 <div className="flex-1">
//                   <h3 className="text-md font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">
//                     {rol.rol_id.nombre}
//                   </h3>
//                   <p className="mt-1 text-sm text-gray-400">
//                     {rol.rol_id.descripcion}
//                   </p>
//                 </div>
//                 <div className="ml-4 flex-shrink-0">
//                   <ArrowRightIcon className="w-5 h-5 text-gray-400 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all" />
//                 </div>
//               </div>
//             </button>
//           ))}
//         </div>
//       </div>
//     </div>
//   );
// }
