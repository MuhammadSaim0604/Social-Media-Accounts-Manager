import React, { useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useVideosStore } from "../../store/videos.store";
import { RootStackParamList, Project } from "../../types";
import Card from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;

function VideoRow({
  project,
  onPress,
}: {
  project: Project;
  onPress: () => void;
}) {
  const date = new Date(project.updatedAt).toLocaleDateString();
  const uploadedCount = project.uploadRecords?.length ?? 0;
  const totalPlatforms = project.account?.platforms?.length ?? 0;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} className="mb-3">
      <Card>
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-1">
            <Text className="text-textPrimary font-semibold text-base" numberOfLines={1}>
              {project.account?.name ?? "Unknown"}
            </Text>
            <Text className="text-textMuted text-xs mt-0.5">
              {project.account?.niche ?? ""}
            </Text>
          </View>
          <Text className="text-textMuted text-xs ml-3">{date}</Text>
        </View>

        <View className="flex-row items-center justify-between mt-1">
          <Badge status={project.status} />
          {totalPlatforms > 0 && (
            <Text className="text-textMuted text-xs">
              📤 {uploadedCount}/{totalPlatforms} platforms
            </Text>
          )}
        </View>
      </Card>
    </TouchableOpacity>
  );
}

export default function VideoLibraryScreen() {
  const navigation = useNavigation<Nav>();
  const { mergedVideos, isLoading, fetchMergedVideos } = useVideosStore();

  useEffect(() => {
    fetchMergedVideos();
  }, []);

  const onRefresh = useCallback(() => fetchMergedVideos(), []);

  if (isLoading && mergedVideos.length === 0)
    return <LoadingSpinner message="Loading videos..." />;

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <FlatList
        data={mergedVideos}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pt-4 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={onRefresh}
            tintColor="#6c63ff"
          />
        }
        ListHeaderComponent={
          <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
            {mergedVideos.length} merged{" "}
            {mergedVideos.length === 1 ? "video" : "videos"}
          </Text>
        }
        ListEmptyComponent={
          <EmptyState
            title="No merged videos yet"
            subtitle="Arrange and merge shot projects to see them here"
            icon="🎬"
          />
        }
        renderItem={({ item }) => (
          <VideoRow
            project={item}
            onPress={() =>
              navigation.navigate("VideoDetail", { projectId: item.id })
            }
          />
        )}
      />
    </SafeAreaView>
  );
}
