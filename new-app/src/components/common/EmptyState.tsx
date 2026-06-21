import React from "react";
import { View, Text } from "react-native";

interface EmptyStateProps {
  title: string;
  subtitle?: string;
  icon?: string;
}

export default function EmptyState({ title, subtitle, icon = "📭" }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center py-16 px-6">
      <Text className="text-5xl mb-4">{icon}</Text>
      <Text className="text-textPrimary text-lg font-semibold text-center">{title}</Text>
      {subtitle && (
        <Text className="text-textSecondary text-sm text-center mt-2">{subtitle}</Text>
      )}
    </View>
  );
}
