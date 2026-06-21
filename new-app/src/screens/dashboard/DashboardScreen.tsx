import React, { useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useAuthStore } from "../../store/auth.store";
import { useVideosStore } from "../../store/videos.store";
import { RootStackParamList } from "../../types";
import Card from "../../components/common/Card";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface StatCardProps {
  label: string;
  value: number;
  color: string;
  emoji: string;
  onPress?: () => void;
}

function StatCard({ label, value, color, emoji, onPress }: StatCardProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={onPress ? 0.75 : 1}
      className="flex-1 min-w-[44%]"
    >
      <Card className="items-start">
        <Text className="text-2xl mb-2">{emoji}</Text>
        <Text className={`text-3xl font-bold ${color}`}>{value}</Text>
        <Text className="text-textSecondary text-xs mt-1 leading-4">{label}</Text>
      </Card>
    </TouchableOpacity>
  );
}

export default function DashboardScreen() {
  const navigation = useNavigation<Nav>();
  const { user, logout } = useAuthStore();
  const { dashboardStats, isLoading, fetchDashboardStats } = useVideosStore();

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const onRefresh = useCallback(() => {
    fetchDashboardStats();
  }, []);

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-4"
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={onRefresh}
            tintColor="#6c63ff"
          />
        }
      >
        <View className="flex-row items-center justify-between mb-6">
          <View>
            <Text className="text-2xl font-bold text-textPrimary">
              ContentPro
            </Text>
            <Text className="text-textSecondary text-sm">
              Hey, {user?.username} 👋
            </Text>
          </View>
          <TouchableOpacity
            onPress={logout}
            className="bg-surfaceHigh border border-border px-3 py-2 rounded-xl"
          >
            <Text className="text-textSecondary text-sm">Logout</Text>
          </TouchableOpacity>
        </View>

        {isLoading && !dashboardStats ? (
          <LoadingSpinner message="Loading dashboard..." />
        ) : (
          <>
            <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
              Overview
            </Text>
            <View className="flex-row flex-wrap gap-3 mb-6">
              <StatCard
                label="Social Accounts"
                value={dashboardStats?.totalAccounts ?? 0}
                color="text-primary"
                emoji="📱"
                onPress={() => navigation.navigate("AccountsList")}
              />
              <StatCard
                label="Pending Reviews"
                value={dashboardStats?.pendingReviews ?? 0}
                color="text-warning"
                emoji="⏳"
                onPress={() => navigation.navigate("PendingReviews")}
              />
              <StatCard
                label="Merging"
                value={dashboardStats?.mergeQueue ?? 0}
                color="text-accent"
                emoji="⚙️"
                onPress={() => navigation.navigate("VideoLibrary")}
              />
              <StatCard
                label="Merged Videos"
                value={dashboardStats?.mergedVideos ?? 0}
                color="text-success"
                emoji="🎬"
                onPress={() => navigation.navigate("VideoLibrary")}
              />
              <StatCard
                label="Partial Uploads"
                value={dashboardStats?.partiallyUploaded ?? 0}
                color="text-warning"
                emoji="📤"
                onPress={() => navigation.navigate("VideoLibrary")}
              />
              <StatCard
                label="Fully Uploaded"
                value={dashboardStats?.fullyUploaded ?? 0}
                color="text-success"
                emoji="✅"
                onPress={() => navigation.navigate("VideoLibrary")}
              />
            </View>

            <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
              Quick Actions
            </Text>
            <View className="gap-3">
              {[
                {
                  emoji: "📱",
                  label: "Manage Accounts",
                  sub: "Create and view social media accounts",
                  screen: "AccountsList" as const,
                },
                {
                  emoji: "⏳",
                  label: "Pending Reviews",
                  sub: "Review and arrange shot videos",
                  screen: "PendingReviews" as const,
                },
                {
                  emoji: "🎬",
                  label: "Video Library",
                  sub: "View merged videos & track uploads",
                  screen: "VideoLibrary" as const,
                },
              ].map((item) => (
                <TouchableOpacity
                  key={item.screen}
                  onPress={() => navigation.navigate(item.screen)}
                  activeOpacity={0.75}
                >
                  <Card className="flex-row items-center gap-4">
                    <Text className="text-3xl">{item.emoji}</Text>
                    <View className="flex-1">
                      <Text className="text-textPrimary font-semibold text-base">
                        {item.label}
                      </Text>
                      <Text className="text-textSecondary text-xs mt-0.5">
                        {item.sub}
                      </Text>
                    </View>
                    <Text className="text-textMuted text-lg">›</Text>
                  </Card>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
