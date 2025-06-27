"use client";

import * as HeroIcons from "@heroicons/react/24/outline";
import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { useState, useEffect, useCallback, Suspense } from "react";
import { useSidebar } from "@/context/SidebarContext";
import { useAuth } from "@/context/AuthContext";
import { GrupoAcceso, rolService } from "@/services/rolService";
import { useQuery } from "@tanstack/react-query";

// Mapeo de nombres de iconos a componentes
const iconMapping: {
  [key: string]: ComponentType<{ className?: string; strokeWidth?: number }>;
} = HeroIcons;

interface SubItem {
  name: string;
  href: string;
  notifications: number;
}

interface NavItem {
  name: string;
  href: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  subitems: SubItem[];
  notifications: number;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

// Componente que usa usePathname
function NavLinksContent() {
  const pathname = usePathname();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const { isCollapsed, closeSidebar } = useSidebar();
  const [isMobile, setIsMobile] = useState(false);
  const { selectedRole, logout } = useAuth();
  const router = useRouter();
  const [isClient, setIsClient] = useState(false);

  // Manejar la hidratación del lado del cliente
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Query para obtener los accesos del rol seleccionado
  const { data: gruposAcceso = [], isLoading } = useQuery({
    queryKey: ["accesos-rol", selectedRole?.rol_id],
    queryFn: async () => {
      if (!selectedRole?.rol_id) {
        throw new Error("Se requiere el ID del rol de usuario");
      }
      return rolService.getAccesosByRol(selectedRole.rol_id.id);
    },
    enabled: !!selectedRole?.rol_id,
  });

  // Función para transformar los grupos de acceso en una estructura jerárquica
  const transformAccesos = (): NavGroup[] => {
    if (!gruposAcceso || gruposAcceso.length === 0) {
      return [];
    }

    return [...gruposAcceso]
      .sort((a, b) => a.orden - b.orden)
      .map(
        (grupo: GrupoAcceso): NavGroup => ({
          group: grupo.nombre,
          items: [...grupo.accesos]
            .filter((acceso) => acceso.tipo === "acceso" && acceso.estado)
            .sort((a, b) => a.orden - b.orden)
            .map((acceso): NavItem => {
              const subitems = [...grupo.accesos]
                .filter(
                  (sub) =>
                    sub.parent_id === acceso.id &&
                    sub.tipo === "subacceso" &&
                    sub.estado
                )
                .sort((a, b) => a.orden - b.orden)
                .map(
                  (sub): SubItem => ({
                    name: sub.nombre,
                    href: sub.ruta,
                    notifications: 0,
                  })
                );

              return {
                name: acceso.nombre,
                href: acceso.ruta,
                icon: iconMapping[acceso.icono] || HeroIcons.HomeIcon,
                subitems,
                notifications: 0,
              };
            }),
        })
      );
  };

  // Función para verificar si una ruta está activa
  const isRouteActive = useCallback(
    (route: string) => {
      // Limpiamos las rutas para asegurar una comparación correcta
      const cleanPathname = pathname.replace(/\/$/, "");
      const cleanRoute = route.replace(/\/$/, "");

      // Aseguramos que la ruta tenga el slash inicial
      const normalizedRoute = cleanRoute.startsWith("/")
        ? cleanRoute
        : `/${cleanRoute}`;

      // Si la ruta es exactamente igual
      if (cleanPathname === normalizedRoute) {
        return true;
      }

      // Si la ruta es la raíz
      if (normalizedRoute === "/") {
        return cleanPathname === "/";
      }

      // Para rutas anidadas
      return cleanPathname.startsWith(normalizedRoute + "/");
    },
    [pathname]
  );

  // Función para expandir y contraer los items
  const toggleItem = (name: string) => {
    if (isCollapsed && !isMobile) return;
    setExpandedItems((prev) =>
      prev.includes(name)
        ? prev.filter((item) => item !== name)
        : [...prev, name]
    );
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  // Función para manejar la navegación y cerrar el sidebar en móvil
  const handleNavigation = (href: string) => {
    if (isMobile) {
      closeSidebar();
    }
    router.push(href);
  };

  // Transformar los accesos
  const links = transformAccesos();

  // Efecto para verificar el tamaño de la pantalla
  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);

    return () => {
      window.removeEventListener("resize", checkScreenSize);
    };
  }, []);

  // Efecto para expandir automáticamente el item padre cuando estás en un subacceso
  useEffect(() => {
    if (links.length > 0) {
      links.forEach((section) => {
        section.items.forEach((item) => {
          if (item.subitems.some((sub) => isRouteActive(sub.href))) {
            setExpandedItems((prev) => {
              if (!prev.includes(item.name)) {
                return [...prev, item.name];
              }
              return prev;
            });
          }
        });
      });
    }
  }, [pathname, links, isRouteActive]);

  // No renderizar hasta que esté en el cliente
  if (!isClient) {
    return <div className="p-4 text-[var(--text-primary)]">Cargando...</div>;
  }

  // Renderizado condicional
  if (isLoading) {
    return (
      <>
        <div className="p-4 text-[var(--text-primary)]">Cargando...</div>
        <div className="mt-auto pt-4 border-t border-[var(--border-color)]">
          <button
            onClick={handleLogout}
            className={clsx(
              "flex w-full items-center gap-2 rounded-md p-2 font-medium hover:bg-[var(--hover-bg)] text-[var(--text-primary)] hover:text-[var(--text-primary)]",
              {
                "justify-center": isCollapsed,
              }
            )}
          >
            <HeroIcons.ArrowLeftOnRectangleIcon className="w-6" />
            {!isCollapsed && <span>Cerrar sesión</span>}
          </button>
        </div>
      </>
    );
  }

  if (!selectedRole || links.length === 0) {
    return (
      <>
        <div className="p-4 text-[var(--text-primary)]">
          No hay accesos disponibles para este rol
        </div>
        <div className="mt-auto pt-4 border-t border-[var(--border-color)]">
          <button
            onClick={handleLogout}
            className={clsx(
              "flex w-full items-center gap-2 rounded-md p-2 font-medium hover:bg-[var(--hover-bg)] text-[var(--text-primary)] hover:text-[var(--text-primary)]",
              {
                "justify-center": isCollapsed,
              }
            )}
          >
            <HeroIcons.ArrowLeftOnRectangleIcon className="w-6" />
            {!isCollapsed && <span>Cerrar sesión</span>}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {links.map((section) => (
        <div key={section.group} className="first:mt-0">
          {!isCollapsed && (
            <div className="my-3 px-2 text-xs text-[var(--text-primary)]">
              {section.group}
            </div>
          )}
          {section.items.map((item) => (
            <div key={item.name}>
              {item.subitems.length > 0 ? (
                <button
                  onClick={() => toggleItem(item.name)}
                  className={clsx(
                    "flex w-full items-center justify-between gap-2 rounded-md p-2 font-medium hover:bg-[var(--hover-bg)] text-[var(--text-primary)] hover:text-[var(--text-primary)] relative group",
                    {
                      "bg-[var(--active-bg)] text-[var(--text-primary)]":
                        isRouteActive(item.href) ||
                        item.subitems.some((sub) => isRouteActive(sub.href)),
                    }
                  )}
                >
                  <div className="flex items-center gap-2">
                    <item.icon className="w-6 text-red-400" />
                    {!isCollapsed && (
                      <>
                        <span className="text-xs">{item.name}</span>
                        {item.notifications > 0 && (
                          <span className="ms-1 bg-[var(--hover-bg)] rounded-[3px] px-1.5 text-[10px] text-cyan-500">
                            {item.notifications}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  {!isCollapsed &&
                    (expandedItems.includes(item.name) ? (
                      <HeroIcons.ChevronDownIcon className="w-4" />
                    ) : (
                      <HeroIcons.ChevronRightIcon className="w-4" />
                    ))}
                  {isCollapsed && (
                    <div className="fixed left-[64px] bg-[var(--background)] text-[var(--text-primary)] text-xs rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-20 border border-[var(--border-color)] min-w-[200px] transform translate-y-0">
                      <div className="px-2 py-1 border-b border-[var(--border-color)] text-xs">
                        {item.name}
                      </div>
                      {item.subitems.length > 0 && (
                        <div className="py-1">
                          {item.subitems.map((subitem) => (
                            <Link
                              key={subitem.name}
                              href={subitem.href}
                              onClick={(e) => {
                                e.preventDefault();
                                handleNavigation(subitem.href);
                              }}
                              className="block px-2 py-1 hover:bg-[var(--hover-bg)] text-[var(--text-primary)] hover:text-[var(--text-primary)] text-xs"
                            >
                              {subitem.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </button>
              ) : (
                <Link
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavigation(item.href);
                  }}
                  className={clsx(
                    "flex w-full items-center justify-between gap-2 rounded-md p-2 font-medium hover:bg-[var(--hover-bg)] text-[var(--text-primary)] hover:text-[var(--text-primary)] relative group",
                    {
                      "bg-[var(--active-bg)] text-red-400": isRouteActive(
                        item.href
                      ),
                    }
                  )}
                >
                  <div className="flex items-center gap-2">
                    <item.icon className="w-6 text-red-400" />
                    {!isCollapsed && (
                      <>
                        <span className="text-xs">{item.name}</span>
                        {item.notifications > 0 && (
                          <span className="ms-1 bg-[var(--hover-bg)] rounded-[3px] px-1.5 text-[10px] text-cyan-500">
                            {item.notifications}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  {isCollapsed && (
                    <div className="fixed left-[64px] bg-[var(--background)] text-[var(--text-primary)] text-xs rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-[9999] border border-[var(--border-color)] min-w-[200px] transform translate-y-0">
                      <div className="px-2 py-1 border-b border-[var(--border-color)] text-xs">
                        {item.name}
                      </div>
                      {item.subitems.length > 0 && (
                        <div className="py-1">
                          {item.subitems.map((subitem) => (
                            <Link
                              key={subitem.name}
                              href={subitem.href}
                              onClick={(e) => {
                                e.preventDefault();
                                handleNavigation(subitem.href);
                              }}
                              className="block px-2 py-1 hover:bg-[var(--hover-bg)] text-[var(--text-primary)] hover:text-[var(--text-primary)] text-xs"
                            >
                              {subitem.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </Link>
              )}
              {/* Subitems */}
              {!isCollapsed && expandedItems.includes(item.name) && (
                <div className="ml-4">
                  {item.subitems.map((subitem) => (
                    <Link
                      key={subitem.name}
                      href={subitem.href}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNavigation(subitem.href);
                      }}
                      className={clsx(
                        "flex w-full items-center gap-2 rounded-md p-2 mt-1 font-medium hover:bg-[var(--hover-bg)] text-[var(--text-primary)] hover:text-[var(--text-primary)] text-xs",
                        {
                          "bg-[var(--hover-bg)] text-red-400": isRouteActive(
                            subitem.href
                          ),
                        }
                      )}
                    >
                      <span className="text-xs">{subitem.name}</span>
                      {subitem.notifications > 0 && (
                        <span className="ms-1 bg-[var(--hover-bg)] rounded-[3px] px-1.5 text-[10px] text-cyan-500">
                          {subitem.notifications}
                        </span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

export default function NavLinks() {
  return (
    <Suspense fallback={<div>Cargando...</div>}>
      <NavLinksContent />
    </Suspense>
  );
}
