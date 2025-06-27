import React from "react";
import Sidenav from "@/components/layout/sidenav";
import Header from "@/components/layout/header";
import { SidebarProvider } from "@/context/SidebarContext";
import { ThemeProvider } from "@/context/ThemeContext";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <SidebarProvider>
        <div className="flex h-screen flex-col md:flex-row md:overflow-hidden bg-[var(--background)]">
          {/* Sidenav de la pagina */}
          <Sidenav />
          <div className="flex-1 flex flex-col h-screen overflow-hidden">
            {/* Header de la pagina */}
            <Header />
            {/* Contenedor de la pagina */}
            <main className="flex-1 overflow-y-auto bg-[var(--content-bg)] p-6">
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </ThemeProvider>
  );
}
