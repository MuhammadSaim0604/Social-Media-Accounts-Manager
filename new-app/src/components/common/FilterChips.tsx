import React from "react";
import { ScrollView, TouchableOpacity, Text, View } from "react-native";

export interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

interface FilterChipsProps {
  options: FilterOption[];
  selected: string;
  onSelect: (value: string) => void;
}

export default function FilterChips({ options, selected, onSelect }: FilterChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="flex-row gap-2 py-0.5"
    >
      {options.map((opt) => {
        const active = selected === opt.value;
        return (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onSelect(opt.value)}
            activeOpacity={0.75}
            className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border ${
              active ? "bg-primary border-primary" : "bg-surface border-border"
            }`}
          >
            <Text
              className={`text-xs font-semibold ${
                active ? "text-white" : "text-textSecondary"
              }`}
            >
              {opt.label}
            </Text>
            {opt.count !== undefined && (
              <View
                className={`h-4 min-w-[16px] rounded-full items-center justify-center px-1 ${
                  active ? "bg-white/20" : "bg-surfaceHigh"
                }`}
              >
                <Text
                  className={`text-[9px] font-bold ${
                    active ? "text-white" : "text-textMuted"
                  }`}
                >
                  {opt.count > 99 ? "99+" : String(opt.count)}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}
