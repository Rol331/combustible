import { useEffect, useCallback, useState } from "react";
import { createPortal } from "react-dom";

// Types
export type ModalSize = "sm" | "md" | "lg" | "xl" | "full";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: ModalSize;
  showCloseButton?: boolean;
  closeOnClickOutside?: boolean;
  closeOnEsc?: boolean;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
  footerClassName?: string;
  footer?: React.ReactNode;
}

// Constants
const MODAL_SIZE_CLASSES: Record<ModalSize, string> = {
  sm: "max-w-md",
  md: "max-w-2xl",
  lg: "max-w-4xl",
  xl: "max-w-7xl",
  full: "max-w-full mx-4",
};

// Component
export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
  showCloseButton = true,
  closeOnClickOutside = true,
  closeOnEsc = true,
  className = "",
  headerClassName = "",
  bodyClassName = "",
  footerClassName = "",
  footer,
}: ModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsMounted(true);
      // Pequeño retraso para permitir que el DOM se actualice antes de iniciar la animación
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsAnimating(true);
        });
      });
    } else {
      setIsAnimating(false);
      const timer = setTimeout(() => {
        setIsMounted(false);
      }, 300); // Ajustar el tiempo de espera para que coincida con la duración de la animación
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleEscKey = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape" && closeOnEsc) {
        onClose();
      }
    },
    [closeOnEsc, onClose]
  );

  useEffect(() => {
    if (isOpen && closeOnEsc) {
      document.addEventListener("keydown", handleEscKey);
      return () => document.removeEventListener("keydown", handleEscKey);
    }
  }, [isOpen, closeOnEsc, handleEscKey]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "unset";
      };
    }
  }, [isOpen]);

  if (!isMounted) return null;

  const modalContent = (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/0 backdrop-blur-sm transition-all duration-500 ease-out"
        style={{ 
          opacity: isAnimating ? 1 : 0,
          backgroundColor: isAnimating ? 'rgba(107, 107, 107, 0.5)' : 'rgba(0, 0, 0, 0)'
        }}
        onClick={closeOnClickOutside ? onClose : undefined}
      />

      <div className="flex min-h-full items-center justify-center text-center">
        <div
          className={`relative transform overflow-hidden rounded-lg bg-[var(--background)] border border-[var(--border-color)] text-left align-bottom transition-all duration-500 ease-out sm:my-8 sm:align-middle w-full shadow-xs ${MODAL_SIZE_CLASSES[size]} ${className} sm:rounded-lg rounded-none h-screen w-screen sm:h-auto sm:w-auto sm:max-h-[90vh] sm:mx-auto`}
          style={{
            opacity: isAnimating ? 1 : 0,
            transform: isAnimating 
              ? 'translateY(0) scale(1)' 
              : 'translateY(-20px) scale(0.98)',
            display: 'flex',
            flexDirection: 'column',
            margin: '0',
            width: '100%',
            maxWidth: size === 'lg' ? '56rem' : undefined
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div
            className={`flex items-center justify-between p-4 border-b border-[var(--border-color)] ${headerClassName} transition-all duration-500 ease-out flex-shrink-0`}
            style={{
              opacity: isAnimating ? 1 : 0,
              transform: isAnimating ? 'translateY(0)' : 'translateY(-10px)',
              transitionDelay: '100ms'
            }}
          >
            {title && (
              <h3 className="font-bold text-[var(--text-secondary)] text-sm">{title}</h3>
            )}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-[var(--text-secondary)] focus:outline-none transition-colors duration-200"
                aria-label="Cerrar"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Body */}
          <div 
            className={`p-6 ${bodyClassName} transition-all duration-500 ease-out overflow-y-auto flex-1`}
            style={{
              opacity: isAnimating ? 1 : 0,
              transform: isAnimating ? 'translateY(0)' : 'translateY(10px)',
              transitionDelay: '200ms'
            }}
          >
            {children}
          </div>

          {/* Footer */}
          {footer && (
            <div
              className={`px-2 py-3 border-t border-white/10 ${footerClassName} transition-all duration-500 ease-out flex-shrink-0`}
              style={{
                opacity: isAnimating ? 1 : 0,
                transform: isAnimating ? 'translateY(0)' : 'translateY(10px)',
                transitionDelay: '300ms'
              }}
            >
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}
