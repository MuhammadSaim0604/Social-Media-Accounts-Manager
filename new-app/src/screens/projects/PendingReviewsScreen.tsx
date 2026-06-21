import React, { useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useProjectsStore } from "../../store/projects.store";
import { RootStackParamList, Project } from "../../types";
import Card from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;

function ProjectRow({
  project,
  onPress,
  onDelete,
}: {
  project: Project;
  onPress: () => void;
  onDelete: () => void;
}) {
  const shotCount = project._count?.shots ?? project.shots?.length ?? 0;
  const date = new Date(project.createdAt).toLocaleDateString();

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} className="mb-3">
      <Card>
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-1">
            <Text className="text-textPrimary font-semibold text-base" numberOfLines={1}>
              {project.account?.name ?? "Unknown Account"}
            </Text>
            <Text className="text-textMuted text-xs mt-0.5">
              {project.account?.niche ?? ""}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onDelete}
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            className="ml-3 p-1"
          >
            <Text className="text-danger text-sm">🗑</Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-between">
          <Badge status={project.status} />
          <View className="flex-row items-center gap-3">
            <Text className="text-textMuted text-xs">🎞 {shotCount} shots</Text>
            <Text className="text-textMuted text-xs">📅 {date}</Text>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

export default function PendingReviewsScreen() {
  const navigation = useNavigation<Nav>();
  const { pendingProjects, isLoading, fetchPending, deleteProject } =
    useProjectsStore();

  useEffect(() => {
    fetchPending();
  }, []);

  const onRefresh = useCallback(() => fetchPending(), []);

  function handleDelete(id: string) {
    Alert.alert("Delete Project", "Delete this project and all its shots?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteProject(id) },
    ]);
  }

  if (isLoading && pendingProjects.length === 0)
    return <LoadingSpinner message="Loading pending projects..." />;

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <FlatList
        data={pendingProjects}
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
            {pendingProjects.length} pending{" "}
            {pendingProjects.length === 1 ? "project" : "projects"}
          </Text>
        }
        ListEmptyComponent={
          <EmptyState
            title="No pending projects"
            subtitle="When n8n sends videos, they'll appear here for review"
            icon="🎞"
          />
        }
        renderItem={({ item }) => (
          <ProjectRow
            project={item}
            onPress={() =>
              navigation.navigate("ProjectDetail", { projectId: item.id })
            }
            onDelete={() => handleDelete(item.id)}
          />
        )}
      />
    </SafeAreaView>
  );
}
