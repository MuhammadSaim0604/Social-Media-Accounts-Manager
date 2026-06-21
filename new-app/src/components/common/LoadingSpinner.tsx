import React from "react";
import { View, ActivityIndicator, Text } from "react-native";

interface LoadingSpinnerProps {
  message?: string;
}

export default function LoadingSpinner({ message }: LoadingSpinnerProps) {
  return (
    <View className="flex-1 items-center justify-center py-16">
      <ActivityIndicator size="large" color="#6c63ff" />
      {message && (
        <Text className="text-textSecondary mt-3 text-sm">{message}</Text>
      )}
    </View>
  );
}
