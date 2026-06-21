import React from "react";
import { View, ActivityIndicator, Text } from "react-native";

export default function LoadingScreen() {
  return (
    <View className="flex-1 bg-bg items-center justify-center">
      <ActivityIndicator size="large" color="#6c63ff" />
      <Text className="text-textSecondary mt-4 text-base">Loading...</Text>
    </View>
  );
}
