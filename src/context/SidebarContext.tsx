'use client';

import { createContext, useContext, useState, useEffect } from 'react';

// Contexto para controlar el sidebar
type SidebarContextType = {
    isCollapsed: boolean;
    isMd: boolean;
    toggleSidebar: () => void;
    closeSidebar: () => void;
};

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
    // Estado para controlar si el sidebar está colapsado
    const [isCollapsed, setIsCollapsed] = useState(false);

    // Estado para controlar si el sidebar está en móvil
    const [isMobile, setIsMobile] = useState(false);
    
    // Estado para controlar si el sidebar está en tamaño md
    const [isMd, setIsMd] = useState(false);

    // Efecto para controlar el tamaño de la pantalla
    useEffect(() => {
        const handleResize = () => {
            const width = window.innerWidth;
            const isMobileView = width < 768;
            const isMdView = width >= 768 && width <= 1280;
            
            setIsMobile(isMobileView);
            setIsMd(isMdView);
            
            // Si es móvil, asegurarse de que esté colapsado
            if (isMobileView) {
                setIsCollapsed(true);
            } else if (isMdView) {
                // En tamaño md, mantener colapsado (modo iconos)
                setIsCollapsed(true);
            } else {
                // En pantallas grandes (lg y xl), mantener expandido
                setIsCollapsed(false);
            }
        };
        
        handleResize();
        window.addEventListener('resize', handleResize);
        
        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    // Efecto para controlar el overlay del sidebar
    useEffect(() => {
        const overlay = document.querySelector('.sidebar-overlay');
        if (overlay) {
            overlay.classList.toggle('hidden', isCollapsed || !isMobile);
        }

        // Agregar event listener para cerrar el sidebar en móvil al hacer clic fuera
        const handleClickOutside = (event: MouseEvent) => {
            const overlay = document.querySelector('.sidebar-overlay');
            
            if (
                !isCollapsed && 
                isMobile && 
                overlay && 
                event.target === overlay
            ) {
                setIsCollapsed(true);
            }
        };

        document.addEventListener('click', handleClickOutside);

        return () => {
            document.removeEventListener('click', handleClickOutside);
        };
    }, [isCollapsed, isMobile]);

    // Función para alternar el estado del sidebar
    const toggleSidebar = () => {
        setIsCollapsed(!isCollapsed);
    };

    // Función para cerrar el sidebar
    const closeSidebar = () => {
        setIsCollapsed(true);
    };

    return (
        <SidebarContext.Provider value={{ isCollapsed, isMd, toggleSidebar, closeSidebar }}>
            {children}
        </SidebarContext.Provider>
    );
}

// Hook para usar el contexto del sidebar
export function useSidebar() {
    const context = useContext(SidebarContext);
    if (context === undefined) {
        throw new Error('useSidebar must be used within a SidebarProvider');
    }
    return context;
} 