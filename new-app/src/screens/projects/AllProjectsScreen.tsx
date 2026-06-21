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
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useProjectsStore } from "../../store/projects.store";
import { RootStackParamList, Project } from "../../types";
import Card from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import SearchBar from "../../components/common/SearchBar";
import FilterChips, { FilterOption } from "../../components/common/FilterChips";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const STATUS_FILTERS: FilterOption[] = [
  { label: "All Status", value: "all" },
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
          <View className="flex-1 mr-3">
            <Text
              className="text-textPrimary font-semibold text-sm"
              numberOfLines={1}
            >
              {project.account?.name ?? "Unknown Account"}
            </Text>
            <Text className="text-textMuted text-xs mt-0.5">
              {project.account?.niche ?? ""}
            </Text>
          </View>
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
        <View className="flex-row items-center justify-between mt-1">
          <Badge status={project.status} />
          <View className="flex-row items-center gap-3">
            <Text className="text-textMuted text-xs">🎞 {shotCount}</Text>
            {isMerged && totalPlatforms > 0 && (
              <Text className="text-textMuted text-xs">
                📤 {uploadedCount}/{totalPlatforms}
              </Text>
            )}
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

export default function AllProjectsScreen() {
  const navigation = useNavigation<Nav>();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const { allProjects, isLoading, fetchAll, deleteProject } =
    useProjectsStore();

  const load = useCallback(() => {
    fetchAll();
  }, [fetchAll]);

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

  const accountOptions = useMemo(() => {
    const seen = new Map<string, string>();
    allProjects.forEach((p) => {
      if (p.account?.id && !seen.has(p.account.id)) {
        seen.set(p.account.id, p.account.name);
      }
    });
    return [
      { label: "All Accounts", value: "all" },
      ...Array.from(seen.entries()).map(([id, name]) => ({
        label: name,
        value: id,
      })),
    ];
  }, [allProjects]);

  const statusCounts = useMemo(() => {
    const base =
      accountFilter === "all"
        ? allProjects
        : allProjects.filter((p) => p.account?.id === accountFilter);
    const c: Record<string, number> = { all: base.length };
    base.forEach((p) => {
      c[p.status] = (c[p.status] ?? 0) + 1;
    });
    return c;
  }, [allProjects, accountFilter]);

  const statusOptions = STATUS_FILTERS.map((f) => ({
    ...f,
    count: statusCounts[f.value] ?? 0,
  }));

  const filtered = useMemo(() => {
    let list = allProjects;
    if (accountFilter !== "all") {
      list = list.filter((p) => p.account?.id === accountFilter);
    }
    if (statusFilter !== "all") {
      list = list.filter((p) => p.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.account?.name?.toLowerCase().includes(q) ||
          p.account?.niche?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [allProjects, accountFilter, statusFilter, search]);

  if (isLoading && allProjects.length === 0) {
    return <LoadingSpinner message="Loading all projects..." />;
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <View className="px-4 pt-3 gap-2 pb-1">
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search by account name or niche..."
        />
        {accountOptions.length > 2 && (
          <FilterChips
            options={accountOptions}
            selected={accountFilter}
            onSelect={(v) => {
              setAccountFilter(v);
              setStatusFilter("all");
            }}
          />
        )}
        <FilterChips
          options={statusOptions}
          selected={statusFilter}
          onSelect={setStatusFilter}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pt-3 pb-8"
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={load}
            tintColor="#6c63ff"
          />
        }
        ListHeaderComponent={
          <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
            {filtered.length} {filtered.length === 1 ? "project" : "projects"}
          </Text>
        }
        ListEmptyComponent={
          <EmptyState
            title="No projects match"
            subtitle="Try adjusting your search or filters"
            icon="🔍"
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
