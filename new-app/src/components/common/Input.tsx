import React from "react";
import { TextInput, Text, View, TextInputProps } from "react-native";

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export default function Input({ label, error, className, ...props }: InputProps) {
  return (
    <View className="mb-4">
      {label && (
        <Text className="text-textSecondary text-sm font-medium mb-1">{label}</Text>
      )}
      <TextInput
        className={`bg-surface border ${error ? "border-danger" : "border-border"} text-textPrimary rounded-xl px-4 py-3 text-base ${className || ""}`}
        placeholderTextColor="#6b7280"
        {...props}
      />
      {error && (
        <Text className="text-danger text-xs mt-1">{error}</Text>
      )}
    </View>
  );
}
