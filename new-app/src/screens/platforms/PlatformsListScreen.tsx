import React from "react";
import { View, Text, FlatList, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAccountsStore } from "../../store/accounts.store";
import { RootStackParamList, PlatformAccount } from "../../types";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import EmptyState from "../../components/common/EmptyState";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "PlatformsList">;

const PLATFORM_ICONS: Record<string, string> = {
  YOUTUBE: "▶️",
  TIKTOK: "🎵",
  INSTAGRAM: "📸",
  FACEBOOK: "👤",
  X: "✖️",
  OTHER: "🌐",
};

function PlatformRow({ platform, onDelete }: { platform: PlatformAccount; onDelete: () => void }) {
  return (
    <Card className="flex-row items-center gap-3 mb-3">
      <Text className="text-2xl">{PLATFORM_ICONS[platform.platform] || "🌐"}</Text>
      <View className="flex-1">
        <Text className="text-textPrimary font-semibold">{platform.platform}</Text>
        {platform.username ? (
          <Text className="text-textSecondary text-xs mt-0.5">@{platform.username}</Text>
        ) : (
          <Text className="text-textMuted text-xs mt-0.5">No username set</Text>
        )}
      </View>
      <TouchableOpacity onPress={onDelete} className="bg-danger/10 px-3 py-1.5 rounded-lg">
        <Text className="text-danger text-sm font-medium">Remove</Text>
      </TouchableOpacity>
    </Card>
  );
}

export default function PlatformsListScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { accountId } = route.params;
  const { selectedAccount, deletePlatform } = useAccountsStore();

  const platforms = selectedAccount?.platforms || [];

  function handleDelete(platformId: string, platform: string) {
    Alert.alert("Remove Platform", `Remove ${platform}?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => deletePlatform(accountId, platformId) },
    ]);
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <FlatList
        data={platforms}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pt-4 pb-24"
        ListEmptyComponent={
          <EmptyState title="No platforms added" subtitle="Add platforms to track uploads" icon="📱" />
        }
        renderItem={({ item }) => (
          <PlatformRow
            platform={item}
            onDelete={() => handleDelete(item.id, item.platform)}
          />
        )}
      />
      <View className="absolute bottom-6 left-4 right-4">
        <Button
          title="+ Add Platform"
          onPress={() => navigation.navigate("AddPlatform", { accountId })}
          size="lg"
        />
      </View>
    </SafeAreaView>
  );
}
