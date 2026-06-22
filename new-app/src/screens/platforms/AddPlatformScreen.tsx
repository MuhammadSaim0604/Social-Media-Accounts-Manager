import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform as RNPlatform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAccountsStore } from "../../store/accounts.store";
import { RootStackParamList, Platform } from "../../types";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";
import Card from "../../components/common/Card";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "AddPlatform">;

const PLATFORMS: { value: Platform; label: string; icon: string }[] = [
  { value: "YOUTUBE", label: "YouTube", icon: "▶️" },
  { value: "TIKTOK", label: "TikTok", icon: "🎵" },
  { value: "INSTAGRAM", label: "Instagram", icon: "📸" },
  { value: "FACEBOOK", label: "Facebook", icon: "👤" },
  { value: "X", label: "X (Twitter)", icon: "✖️" },
  { value: "OTHER", label: "Other", icon: "🌐" },
];

export default function AddPlatformScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { accountId } = route.params;
  const { addPlatform } = useAccountsStore();

  const [selectedPlatform, setSelectedPlatform] = useState<Platform | null>(null);
  const [username, setUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleAdd() {
    if (!selectedPlatform) {
      Alert.alert("Required", "Please select a platform");
      return;
    }
    setIsLoading(true);
    try {
      await addPlatform(accountId, {
        platform: selectedPlatform,
        username: username.trim() || undefined,
      });
      navigation.goBack();
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to add platform");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={RNPlatform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1" contentContainerClassName="px-4 py-6" keyboardShouldPersistTaps="handled">
          <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
            Select Platform
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-6">
            {PLATFORMS.map((p) => (
              <TouchableOpacity
                key={p.value}
                onPress={() => setSelectedPlatform(p.value)}
                activeOpacity={0.75}
              >
                <Card
                  className={`flex-row items-center gap-2 px-4 py-2 ${
                    selectedPlatform === p.value
                      ? "border-primary bg-primary/10"
                      : ""
                  }`}
                >
                  <Text>{p.icon}</Text>
                  <Text
                    className={`text-sm font-medium ${
                      selectedPlatform === p.value
                        ? "text-primary"
                        : "text-textPrimary"
                    }`}
                  >
                    {p.label}
                  </Text>
                </Card>
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label="Username (optional)"
            value={username}
            onChangeText={setUsername}
            placeholder="@yourusername"
            autoCapitalize="none"
          />

          <View className="gap-3 mt-2">
            <Button
              title="Add Platform"
              onPress={handleAdd}
              loading={isLoading}
              size="lg"
              disabled={!selectedPlatform}
            />
            <Button title="Cancel" variant="ghost" onPress={() => navigation.goBack()} size="lg" />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
