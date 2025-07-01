"use client";

import Link from "next/link";
import NavLinks from "@/components/layout/nav-links";
import { PowerIcon, ArrowPathIcon } from "@heroicons/react/24/outline";
import { useSidebar } from "@/context/SidebarContext";
import clsx from "clsx";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Image from "next/image";
import { syncAllData } from "@/hooks/useTipos";
import { toast } from "react-hot-toast";

export default function SideNav() {
  const { isCollapsed } = useSidebar();
  const [isMobile, setIsMobile] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const { logout } = useAuth();
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 768);
      setIsDesktop(window.innerWidth >= 1024);
    };

    checkScreenSize();
    window.addEventListener("resize", checkScreenSize);

    return () => {
      window.removeEventListener("resize", checkScreenSize);
    };
  }, []);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleSync = async () => {
    try {
      setIsSyncing(true);
      await syncAllData();
      toast.success("Datos sincronizados correctamente");
      // Recargar la página después de la sincronización
      window.location.reload();
    } catch (error) {
      console.error("Error al sincronizar:", error);
      toast.error("Error al sincronizar los datos");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <>
      <div
        className={clsx(
          "flex h-full flex-col bg-[var(--sidebar-bg)] transition-all duration-300 shadow-xs",
          "fixed md:relative z-30 sidebar",
          {
            "w-16": isCollapsed && !isMobile,
            "w-60": !isCollapsed,
            "-translate-x-full": isCollapsed && isMobile,
            "translate-x-0": !isCollapsed || !isMobile,
          }
        )}
        style={{ isolation: "isolate" }}
      >
        <Link
          className="flex h-15 items-end justify-start p-4 shadow-xs"
          href="/home"
        >
          <div
            className={clsx(
              "w-full flex items-center justify-center transition-all duration-300",
              isCollapsed && !isDesktop ? "scale-75" : ""
            )}
          >
            <div
              className={clsx("relative w-10 h-10", !isCollapsed && "hidden")}
            >
              <Image
                src="/icons/icon.svg"
                alt="Velimaq Icon"
                fill
                className="object-contain"
                loading="eager"
                sizes="40px"
              />
            </div>
            <div
              className={clsx(
                "relative w-[350px] h-20",
                isCollapsed && "hidden"
              )}
            >
              <Image
                src="/assets/images/brand-logos/logo_velimaq.svg"
                alt="Velimaq Logo"
                fill
                className="object-contain"
                loading="eager"
                sizes="350px"
                quality={100}
              />
            </div>
          </div>
        </Link>

        <div
          className={clsx("flex flex-col h-[calc(100%-60px)]", {
            "overflow-hidden": isCollapsed && !isMobile,
            "overflow-y-auto": !isCollapsed || isMobile,
          })}
        >
          <div className="flex flex-col space-y-2 p-3 flex-1 overflow-x-hidden">
            <NavLinks />
            <div className="h-auto w-full grow rounded-md"></div>
          </div>
          <div className="text-center p-2 border-t border-[var(--border-color)] space-y-2">
            <button
              onClick={handleSync}
              disabled={isSyncing}
              className={clsx(
                "flex cursor-pointer items-center justify-center gap-1 text-xs p-2 rounded-md bg-[var(--content-bg)] hover:bg-gray-500/10 w-full",
                isSyncing && "opacity-50 cursor-not-allowed"
              )}
            >
              <ArrowPathIcon
                className={clsx("w-4", isSyncing && "animate-spin")}
              />
              {!isCollapsed && (
                <div>
                  {isSyncing ? "Sincronizando..." : "Sincronizar datos"}
                </div>
              )}
            </button>
            <button
              onClick={handleLogout}
              className="flex cursor-pointer items-center justify-center gap-1 text-xs p-2 rounded-md bg-[var(--content-bg)] hover:bg-gray-500/10 w-full"
            >
              <PowerIcon className="w-4" />
              {!isCollapsed && <div>Desconectar</div>}
            </button>
          </div>
        </div>
      </div>
      <div
        className={clsx(
          "fixed inset-0 bg-black/50 z-10 sidebar-overlay",
          isMobile && !isCollapsed ? "block" : "hidden"
        )}
      />
    </>
  );
}
