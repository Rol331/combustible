import { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "danger" | "info" | "primary" | "secondary" | "success";
  light?: boolean;
  outline?: boolean;
  size?: "lg" | "md" | "sm";
}

export default function Button({
  children,
  className,
  variant = "primary",
  light = false,
  outline = false,
  size = "md",
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles =
    "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 text-xs";

  const variants = {
    danger: outline
      ? "border border-red-500 text-red-500 hover:bg-red-500/10"
      : light
      ? "bg-red-100/60 text-red-500 hover:bg-red-500/20"
      : "bg-red-500 text-white hover:bg-red-400",
    info: outline
      ? "border border-blue-500 text-blue-500 hover:bg-blue-500/10"
      : light
      ? "bg-blue-200/60 text-blue-500 hover:bg-blue-500/20"
      : "bg-blue-500 text-white hover:bg-blue-400",
    primary: outline
      ? "border border-indigo-500 text-indigo-500 hover:bg-indigo-500/10"
      : light
      ? "bg-indigo-100/60 text-indigo-500 hover:bg-indigo-500/20"
      : "bg-indigo-500 text-white hover:bg-indigo-400",
    secondary: outline
      ? "border border-gray-500 text-gray-500 hover:bg-gray-500/10"
      : light
      ? "bg-gray-300/60 text-gray-500 hover:bg-gray-500/20"
      : "bg-gray-500 text-white hover:bg-gray-400",
    success: outline
      ? "border border-green-500 text-green-500 hover:bg-green-500/10"
      : light
      ? "bg-green-100/60 text-green-500 hover:bg-green-500/20"
      : "bg-green-500 text-white hover:bg-green-400",
  };

  const sizes = {
    lg: "text-base px-6 py-3",
    md: "px-4 py-2",
    sm: "px-2 py-1",
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
