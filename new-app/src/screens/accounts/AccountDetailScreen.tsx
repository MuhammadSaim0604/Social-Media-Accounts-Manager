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

function QuickNavButton({
  emoji,
  label,
  sub,
  onPress,
}: {
  emoji: string;
  label: string;
  sub: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} className="flex-1">
      <Card className="items-start gap-1">
        <Text className="text-2xl">{emoji}</Text>
        <Text className="text-textPrimary font-semibold text-sm">{label}</Text>
        <Text className="text-textMuted text-xs">{sub}</Text>
      </Card>
    </TouchableOpacity>
  );
}

export default function AccountDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { accountId } = route.params;
  const { selectedAccount, isLoading, fetchAccount, deletePlatform } =
    useAccountsStore();

  useEffect(() => {
    fetchAccount(accountId);
  }, [accountId]);

  if (isLoading && !selectedAccount)
    return <LoadingSpinner message="Loading account..." />;
  if (!selectedAccount) return null;

  const webhookUrl = `[YOUR_SERVER_URL]/api/webhook/${selectedAccount.webhookToken}`;
  const projectCount = selectedAccount._count?.projects ?? 0;
  const platformCount = selectedAccount.platforms?.length ?? 0;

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
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => fetchAccount(accountId)}
            tintColor="#6c63ff"
          />
        }
      >
        {/* Header card */}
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
              onPress={() =>
                navigation.navigate("EditAccount", { accountId })
              }
              className="bg-surfaceHigh border border-border px-3 py-1.5 rounded-lg ml-3"
            >
              <Text className="text-textSecondary text-sm">Edit</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Stats row */}
        <View className="flex-row gap-3 mb-4">
          <Card className="flex-1 items-center py-3">
            <Text className="text-2xl font-bold text-primary">
              {projectCount}
            </Text>
            <Text className="text-textMuted text-xs mt-1">Projects</Text>
          </Card>
          <Card className="flex-1 items-center py-3">
            <Text className="text-2xl font-bold text-accent">
              {platformCount}
            </Text>
            <Text className="text-textMuted text-xs mt-1">Platforms</Text>
          </Card>
        </View>

        {/* Quick navigation */}
        <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
          Content
        </Text>
        <View className="flex-row gap-3 mb-3">
          <QuickNavButton
            emoji="📂"
            label="All Projects"
            sub="Every status"
            onPress={() =>
              navigation.navigate("AccountProjects", {
                accountId,
                accountName: selectedAccount.name,
              })
            }
          />
          <QuickNavButton
            emoji="🎬"
            label="Merged Videos"
            sub="Ready to upload"
            onPress={() =>
              navigation.navigate("AccountProjects", {
                accountId,
                accountName: selectedAccount.name,
              })
            }
          />
        </View>
        <Button
          title="＋ Create New Project"
          variant="secondary"
          onPress={() =>
            navigation.navigate("CreateProject", {
              accountId,
              accountName: selectedAccount.name,
            })
          }
          className="mb-4"
        />

        {/* Webhook */}
        <Card className="mb-4">
          <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-2">
            N8N Webhook URL
          </Text>
          <Text className="text-textPrimary text-xs font-mono bg-surfaceHigh rounded-lg px-3 py-2 mb-3">
            {webhookUrl}
          </Text>
          <Button
            title="Share Webhook URL"
            variant="secondary"
            size="sm"
            onPress={shareWebhook}
          />
        </Card>

        {/* Platforms */}
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest">
            Platforms ({platformCount})
          </Text>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate("PlatformsList", { accountId })
            }
          >
            <Text className="text-primary text-sm font-medium">Manage →</Text>
          </TouchableOpacity>
        </View>

        {platformCount === 0 ? (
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
                  <Text className="text-textPrimary font-medium">
                    {p.platform}
                  </Text>
                  {p.username ? (
                    <Text className="text-textSecondary text-xs mt-0.5">
                      @{p.username}
                    </Text>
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
