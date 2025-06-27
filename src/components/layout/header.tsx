"use client";

import { useEffect, useState } from "react";
import {
  MagnifyingGlassIcon,
  Bars3CenterLeftIcon,
  SunIcon,
  BellIcon,
  Squares2X2Icon,
  ArrowsPointingOutIcon,
  Cog6ToothIcon,
} from "@heroicons/react/24/outline";
import { useSidebar } from "@/context/SidebarContext";
import { useTheme } from "@/context/ThemeContext";
import Image from 'next/image';
// import { authService } from "@/services/authService";

export default function Header() {
  const { toggleSidebar } = useSidebar();
  const { toggleTheme } = useTheme();
  const [userName, setUserName] = useState<string>("");
  const [userRole, setUserRole] = useState<string>("");

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const user = localStorage.getItem("user");
    const selectedRole = localStorage.getItem("selectedRole");
    if (user) {
      const userData = JSON.parse(user);
      setUserName(userData.name || "Usuario");
    }
    if (selectedRole) {
      const roleData = JSON.parse(selectedRole);
      setUserRole(roleData.rol_id.nombre || "Sin rol");
    }
  }, []);

  return (
    <header className="flex-none flex h-[60px] items-center justify-between px-4 bg-[var(--header-bg)] sticky top-0 z-10 shadow-xs">
      <button
        onClick={toggleSidebar}
        className="flex items-center gap-2 hover:bg-[var(--hover-bg)] p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <Bars3CenterLeftIcon
          className="w-6.5"
          strokeWidth={1.7}
        />
      </button>
      <div className="flex items-center">
        <ul className="flex items-center gap-2 md:gap-5">
          <li className="hover:bg-[var(--hover-bg)] p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] md:block">
            <MagnifyingGlassIcon className="w-5" strokeWidth={2} />
          </li>
          <li 
            onClick={toggleTheme}
            className="hover:bg-[var(--hover-bg)] p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hidden md:block cursor-pointer"
          >
            <SunIcon className="w-5" strokeWidth={2} />
          </li>
          <li className="hover:bg-[var(--hover-bg)] p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hidden md:block">
            <BellIcon className="w-5" strokeWidth={2} />
          </li>
          <li className="hover:bg-[var(--hover-bg)] p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hidden lg:block">
            <Squares2X2Icon className="w-5" strokeWidth={2} />
          </li>
          <li 
            onClick={toggleFullscreen}
            className="hover:bg-[var(--hover-bg)] p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hidden lg:block cursor-pointer"
          >
            <ArrowsPointingOutIcon className="w-5" strokeWidth={2} />
          </li>
          <li className="flex items-center text-[var(--text-secondary)] hidden md:flex">
            <Image
              src="/assets/images/faces/15.jpg"
              alt="avatar"
              width={32}
              height={32}
              className="me-2 rounded-full"
            />
            <div className="flex flex-col text-xs">
              <span className="text-[var(--text-primary)] text-center font-bold">
                {userName}
              </span>
              <span className="text-[var(--text-secondary)] text-center">{userRole}</span>
            </div>
          </li>
          <li className="hover:bg-[var(--hover-bg)] p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            <Cog6ToothIcon
              className="w-5 animate-spin"
              strokeWidth={2}
              style={{ animationDuration: "5000ms" }}
            />
          </li>
        </ul>
      </div>
    </header>
  );
}
