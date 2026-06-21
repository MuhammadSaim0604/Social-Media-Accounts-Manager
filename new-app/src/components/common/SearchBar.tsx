import React from "react";
import { View, TextInput, TouchableOpacity, Text } from "react-native";

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  className?: string;
}

export default function SearchBar({
  value,
  onChangeText,
  placeholder = "Search...",
  className,
}: SearchBarProps) {
  return (
    <View
      className={`flex-row items-center bg-surface border border-border rounded-xl px-3 gap-2 ${className ?? ""}`}
    >
      <Text className="text-textMuted text-sm">🔍</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#555"
        className="flex-1 text-textPrimary text-sm py-3"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      {value.length > 0 && (
        <TouchableOpacity
          onPress={() => onChangeText("")}
          hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
        >
          <Text className="text-textMuted text-xl leading-none">×</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
