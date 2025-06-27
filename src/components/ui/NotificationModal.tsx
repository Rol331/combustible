import { ReactNode } from "react";
import Modal, { ModalProps } from "./Modal";

export type NotificationType = "success" | "error" | "warning" | "info";

interface NotificationModalProps extends Omit<ModalProps, "children"> {
  type: NotificationType;
  message: string;
  description?: string;
  icon?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  showActions?: boolean;
}

const TYPE_STYLES: Record<NotificationType, { icon: string; color: string }> = {
  success: {
    icon: "M5 13l4 4L19 7",
    color: "text-green-500",
  },
  error: {
    icon: "M6 18L18 6M6 6l12 12",
    color: "text-red-500",
  },
  warning: {
    icon: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
    color: "text-yellow-500",
  },
  info: {
    icon: "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    color: "text-blue-500",
  },
};

export default function NotificationModal({
  type,
  message,
  description,
  icon,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  onConfirm,
  onCancel,
  showActions = true,
  ...modalProps
}: NotificationModalProps) {
  const { icon: defaultIcon, color } = TYPE_STYLES[type];

  const footer = showActions ? (
    <div className="flex justify-end gap-3">
      {onCancel && (
        <button
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600 transition-colors"
        >
          {cancelText}
        </button>
      )}
      {onConfirm && (
        <button
          onClick={onConfirm}
          className={`px-4 py-2 text-sm font-medium text-[var(--text-secondary)] rounded-md transition-colors ${
            type === "success"
              ? "bg-green-600 hover:bg-green-700"
              : type === "error"
              ? "bg-red-600 hover:bg-red-700"
              : type === "warning"
              ? "bg-yellow-600 hover:bg-yellow-700"
              : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {confirmText}
        </button>
      )}
    </div>
  ) : null;

  return (
    <Modal
      size="sm"
      showCloseButton={false}
      closeOnClickOutside={false}
      closeOnEsc={false}
      footer={footer}
      {...modalProps}
    >
      <div className="flex flex-col items-center text-center">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${color} mb-4`}>
          {icon || (
            <svg
              className="w-6 h-6"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d={defaultIcon} />
            </svg>
          )}
        </div>
        <h3 className="text-lg font-medium text-[var(--text-secondary)] mb-2">{message}</h3>
        {description && (
          <p className="text-sm text-gray-400">{description}</p>
        )}
      </div>
    </Modal>
  );
} 