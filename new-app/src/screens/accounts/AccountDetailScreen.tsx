import React, { useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Share,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAccountsStore } from "../../store/accounts.store";
import { RootStackParamList } from "../../types";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "AccountDetail">;

const PLATFORM_ICONS: Record<string, string> = {
  YOUTUBE: "▶️",
  TIKTOK: "🎵",
  INSTAGRAM: "📸",
  FACEBOOK: "👤",
  X: "✖️",
  OTHER: "🌐",
};

export default function AccountDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { accountId } = route.params;
  const { selectedAccount, isLoading, fetchAccount, deletePlatform } = useAccountsStore();

  useEffect(() => {
    fetchAccount(accountId);
  }, [accountId]);

  if (isLoading && !selectedAccount) return <LoadingSpinner message="Loading account..." />;
  if (!selectedAccount) return null;

  const webhookUrl = `[YOUR_SERVER_URL]/api/webhook/${selectedAccount.webhookToken}`;

  async function shareWebhook() {
    try {
      await Share.share({ message: webhookUrl, title: "n8n Webhook URL" });
    } catch {}
  }

  function confirmDeletePlatform(platformId: string, platform: string) {
    Alert.alert("Remove Platform", `Remove ${platform} from this account?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => deletePlatform(accountId, platformId),
      },
    ]);
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-4 pb-10"
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => fetchAccount(accountId)}
            tintColor="#6c63ff"
          />
        }
      >
        <Card className="mb-4">
          <View className="flex-row justify-between items-start">
            <View className="flex-1">
              <Text className="text-textPrimary text-xl font-bold">
                {selectedAccount.name}
              </Text>
              <Text className="text-primary text-sm font-medium mt-0.5">
                {selectedAccount.niche}
              </Text>
              {selectedAccount.description ? (
                <Text className="text-textSecondary text-sm mt-2">
                  {selectedAccount.description}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate("EditAccount", { accountId })}
              className="bg-surfaceHigh border border-border px-3 py-1.5 rounded-lg ml-3"
            >
              <Text className="text-textSecondary text-sm">Edit</Text>
            </TouchableOpacity>
          </View>
        </Card>

        <Card className="mb-4">
          <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-2">
            N8N Webhook URL
          </Text>
          <Text className="text-textPrimary text-xs font-mono bg-surfaceHigh rounded-lg px-3 py-2 mb-3">
            {webhookUrl}
          </Text>
          <Button title="Share Webhook URL" variant="secondary" size="sm" onPress={shareWebhook} />
        </Card>

        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest">
            Platforms ({selectedAccount.platforms?.length ?? 0})
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate("PlatformsList", { accountId })}
          >
            <Text className="text-primary text-sm font-medium">Manage →</Text>
          </TouchableOpacity>
        </View>

        {(selectedAccount.platforms?.length ?? 0) === 0 ? (
          <Card className="mb-4">
            <Text className="text-textSecondary text-sm text-center py-2">
              No platforms added yet
            </Text>
          </Card>
        ) : (
          <View className="mb-4 gap-2">
            {selectedAccount.platforms?.map((p) => (
              <Card key={p.id} className="flex-row items-center gap-3">
                <Text className="text-2xl">
                  {PLATFORM_ICONS[p.platform] || "🌐"}
                </Text>
                <View className="flex-1">
                  <Text className="text-textPrimary font-medium">{p.platform}</Text>
                  {p.username ? (
                    <Text className="text-textSecondary text-xs mt-0.5">@{p.username}</Text>
                  ) : null}
                </View>
                <TouchableOpacity
                  onPress={() => confirmDeletePlatform(p.id, p.platform)}
                >
                  <Text className="text-danger text-sm">Remove</Text>
                </TouchableOpacity>
              </Card>
            ))}
          </View>
        )}

        <Button
          title="+ Add Platform"
          variant="secondary"
          onPress={() => navigation.navigate("AddPlatform", { accountId })}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
