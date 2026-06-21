import React from "react";
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  TouchableOpacityProps,
  View,
} from "react-native";

type Variant = "primary" | "secondary" | "danger" | "ghost" | "success";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: React.ReactNode;
}

const variantClasses: Record<Variant, { container: string; text: string }> = {
  primary: { container: "bg-primary", text: "text-white font-semibold" },
  secondary: { container: "bg-surfaceHigh border border-border", text: "text-textPrimary font-semibold" },
  danger: { container: "bg-danger", text: "text-white font-semibold" },
  ghost: { container: "bg-transparent border border-border", text: "text-textSecondary font-medium" },
  success: { container: "bg-success", text: "text-white font-semibold" },
};

const sizeClasses: Record<Size, { container: string; text: string }> = {
  sm: { container: "px-3 py-2 rounded-lg", text: "text-sm" },
  md: { container: "px-5 py-3 rounded-xl", text: "text-base" },
  lg: { container: "px-6 py-4 rounded-xl", text: "text-lg" },
};

export default function Button({
  title,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  disabled,
  className,
  ...props
}: ButtonProps) {
  const v = variantClasses[variant];
  const s = sizeClasses[size];
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      className={`${v.container} ${s.container} flex-row items-center justify-center gap-2 ${isDisabled ? "opacity-50" : ""} ${className || ""}`}
      disabled={isDisabled}
      activeOpacity={0.75}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <>{icon && <View>{icon}</View>}</>
      )}
      <Text className={`${v.text} ${s.text}`}>{title}</Text>
    </TouchableOpacity>
  );
}
