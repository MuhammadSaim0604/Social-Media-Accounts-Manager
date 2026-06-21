import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useNavigation,
  useRoute,
  RouteProp,
  useFocusEffect,
} from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useProjectsStore } from "../../store/projects.store";
import { RootStackParamList, Project } from "../../types";
import Card from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import FilterChips, { FilterOption } from "../../components/common/FilterChips";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "AccountProjects">;

const STATUS_FILTERS: FilterOption[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "PENDING_REVIEW" },
  { label: "Arranged", value: "SHOTS_ARRANGED" },
  { label: "Merging", value: "MERGING" },
  { label: "Merged", value: "MERGED" },
  { label: "Uploading", value: "UPLOADING" },
  { label: "Done", value: "FULLY_UPLOADED" },
];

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
  const uploadedCount = project.uploadRecords?.length ?? 0;
  const totalPlatforms = project.account?.platforms?.length ?? 0;
  const isMerged = ["MERGED", "UPLOADING", "FULLY_UPLOADED"].includes(
    project.status
  );
  const dateStr = new Date(project.updatedAt).toLocaleDateString();

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} className="mb-3">
      <Card>
        <View className="flex-row items-start justify-between mb-2">
          <Badge status={project.status} />
          <View className="flex-row items-center gap-2">
            <Text className="text-textMuted text-xs">{dateStr}</Text>
            <TouchableOpacity
              onPress={onDelete}
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <Text className="text-danger text-sm">🗑</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View className="flex-row items-center gap-4 mt-1 flex-wrap">
          <Text className="text-textMuted text-xs">🎞 {shotCount} shots</Text>
          {isMerged && totalPlatforms > 0 && (
            <Text className="text-textMuted text-xs">
              📤 {uploadedCount}/{totalPlatforms} platforms
            </Text>
          )}
        </View>
      </Card>
    </TouchableOpacity>
  );
}

export default function AccountProjectsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { accountId } = route.params;
  const [statusFilter, setStatusFilter] = useState("all");
  const { allProjects, isLoading, fetchAll, deleteProject } =
    useProjectsStore();

  const load = useCallback(() => {
    fetchAll({ accountId });
  }, [accountId, fetchAll]);

  useFocusEffect(load);

  function handleDelete(id: string) {
    Alert.alert("Delete Project", "Delete this project and all its shots?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteProject(id);
          load();
        },
      },
    ]);
  }

  function handlePress(project: Project) {
    if (["MERGED", "UPLOADING", "FULLY_UPLOADED"].includes(project.status)) {
      navigation.navigate("VideoDetail", { projectId: project.id });
    } else {
      navigation.navigate("ProjectDetail", { projectId: project.id });
    }
  }

  const statusCounts = useMemo(() => {
    const c: Record<string, number> = { all: allProjects.length };
    allProjects.forEach((p) => {
      c[p.status] = (c[p.status] ?? 0) + 1;
    });
    return c;
  }, [allProjects]);

  const filterOptions = STATUS_FILTERS.map((f) => ({
    ...f,
    count: statusCounts[f.value] ?? 0,
  }));

  const filtered = useMemo(
    () =>
      statusFilter === "all"
        ? allProjects
        : allProjects.filter((p) => p.status === statusFilter),
    [allProjects, statusFilter]
  );

  if (isLoading && allProjects.length === 0) {
    return <LoadingSpinner message="Loading projects..." />;
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <View className="px-4 pt-3 pb-1">
        <FilterChips
          options={filterOptions}
          selected={statusFilter}
          onSelect={setStatusFilter}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pt-2 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={load}
            tintColor="#6c63ff"
          />
        }
        ListHeaderComponent={
          <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
            {filtered.length}{" "}
            {statusFilter === "all"
              ? "total"
              : statusFilter.replace(/_/g, " ").toLowerCase()}{" "}
            {filtered.length === 1 ? "project" : "projects"}
          </Text>
        }
        ListEmptyComponent={
          <EmptyState
            title="No projects found"
            subtitle="Adjust the filter or wait for n8n to send new videos"
            icon="📂"
          />
        }
        renderItem={({ item }) => (
          <ProjectRow
            project={item}
            onPress={() => handlePress(item)}
            onDelete={() => handleDelete(item.id)}
          />
        )}
      />
    </SafeAreaView>
  );
}
