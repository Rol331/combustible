"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import NotificationModal from '@/components/ui/NotificationModal';

type NotificationType = 'success' | 'error' | 'warning' | 'info';

interface ModalContextType {
  openModal: (props: {
    type: NotificationType;
    message: string;
    description?: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  }) => void;
  closeModal: () => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export function ModalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [modalProps, setModalProps] = useState<{
    type: NotificationType;
    message: string;
    description?: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  } | null>(null);

  const openModal = useCallback((props: {
    type: NotificationType;
    message: string;
    description?: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  }) => {
    setModalProps(props);
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    setModalProps(null);
  }, []);

  return (
    <ModalContext.Provider value={{ openModal, closeModal }}>
      {children}
      {modalProps && (
        <NotificationModal
          isOpen={isOpen}
          onClose={closeModal}
          {...modalProps}
          onConfirm={() => {
            modalProps.onConfirm?.();
            closeModal();
          }}
          onCancel={() => {
            modalProps.onCancel?.();
            closeModal();
          }}
        />
      )}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const context = useContext(ModalContext);
  if (context === undefined) {
    throw new Error('useModal debe ser usado dentro de un ModalProvider');
  }
  return context;
} 