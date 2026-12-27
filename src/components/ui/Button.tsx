import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "glass" | "white" | "danger" | "success" | "brand";
  size?: "sm" | "md" | "lg" | "icon";
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
  type?: "button" | "submit" | "reset";
}

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  icon: Icon,
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  const baseStyles =
    "inline-flex items-center justify-center font-medium rounded-lg transition-colors duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950/25 dark:focus-visible:ring-zinc-100/25 disabled:opacity-50 disabled:pointer-events-none cursor-pointer";

  const sizeStyles = {
    sm: "px-3 py-1.5 text-xs gap-1.5 min-h-[34px]",
    md: "px-4 py-2 text-sm gap-2 min-h-[38px]",
    lg: "px-5 py-2.5 text-sm gap-2 min-h-[44px]",
    icon: "p-2 min-h-[36px] min-w-[36px] rounded-lg",
  };

  const variantStyles = {
    primary:
      "bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-zinc-50 dark:hover:bg-zinc-200 dark:text-zinc-950 shadow-sm",
    brand:
      "bg-zinc-950 hover:bg-zinc-800 text-white dark:bg-zinc-50 dark:hover:bg-zinc-200 dark:text-zinc-950 shadow-sm",
    secondary:
      "bg-zinc-100 hover:bg-zinc-200/80 text-zinc-950 border border-zinc-200/80 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-100 dark:border-zinc-700/80",
    outline:
      "border border-zinc-200 hover:bg-zinc-50 hover:border-zinc-300 bg-white text-zinc-700 hover:text-zinc-950 dark:bg-transparent dark:border-zinc-800 dark:hover:bg-zinc-900 dark:hover:border-zinc-700 dark:text-zinc-300 dark:hover:text-zinc-50",
    ghost:
      "bg-transparent hover:bg-zinc-100 text-zinc-600 hover:text-zinc-950 dark:hover:bg-zinc-800/70 dark:text-zinc-400 dark:hover:text-zinc-50",
    glass:
      "border border-white/20 bg-white/10 hover:bg-white/20 text-white backdrop-blur-md shadow-sm",
    white:
      "bg-white hover:bg-zinc-50 text-zinc-950 font-semibold border border-zinc-200 shadow-sm",
    danger:
      "bg-red-600 hover:bg-red-700 text-white shadow-sm",
    success:
      "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm",
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        baseStyles,
        sizeStyles[size] || sizeStyles.md,
        variantStyles[variant] || variantStyles.primary,
        className
      )}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-current" />
          {children && <span>{children}</span>}
        </>
      ) : (
        <>
          {Icon && <Icon className="w-4 h-4" />}
          {children}
        </>
      )}
    </button>
  );
}
