import React, { useEffect, useCallback, useState, useMemo } from "react";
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
import SearchBar from "../../components/common/SearchBar";
import FilterChips from "../../components/common/FilterChips";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const STATUS_FILTERS = [
  { label: "All", value: "all" },
  { label: "Pending Review", value: "PENDING_REVIEW" },
  { label: "Arranged", value: "SHOTS_ARRANGED" },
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
  const { pendingProjects, isLoading, fetchPending, deleteProject } = useProjectsStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchPending();
  }, []);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchPending(true);
    setIsRefreshing(false);
  }, []);

  function handleDelete(id: string) {
    Alert.alert("Delete Project", "Delete this project and all its shots?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteProject(id) },
    ]);
  }

  const uniqueAccounts = useMemo(() => {
    const seen = new Map<string, string>();
    pendingProjects.forEach((p) => {
      if (p.account?.id && !seen.has(p.account.id)) seen.set(p.account.id, p.account.name);
    });
    return seen;
  }, [pendingProjects]);

  const accountFilters = useMemo(
    () => [
      { label: "All Accounts", value: "all" },
      ...Array.from(uniqueAccounts.entries()).map(([id, name]) => ({ label: name, value: id })),
    ],
    [uniqueAccounts]
  );

  const filtered = useMemo(() => {
    let list = pendingProjects;
    if (statusFilter !== "all") list = list.filter((p) => p.status === statusFilter);
    if (accountFilter !== "all") list = list.filter((p) => p.account?.id === accountFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.account?.name?.toLowerCase().includes(q) ||
          p.account?.niche?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [pendingProjects, statusFilter, accountFilter, search]);

  if (isLoading && pendingProjects.length === 0) {
    return <LoadingSpinner message="Loading pending projects..." />;
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pb-8 pt-2"
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#6c63ff" />
        }
        ListHeaderComponent={
          <View className="gap-2 mb-3">
            <TouchableOpacity
              onPress={() => navigation.navigate("CreateProject")}
              activeOpacity={0.8}
              className="bg-accent rounded-xl px-4 py-3 flex-row items-center justify-center gap-2 mb-1"
            >
              <Text className="text-white font-semibold text-sm">＋ New Project</Text>
            </TouchableOpacity>
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search by account name..."
            />
            <FilterChips
              options={STATUS_FILTERS}
              selected={statusFilter}
              onSelect={setStatusFilter}
            />
            {accountFilters.length > 2 && (
              <FilterChips
                options={accountFilters}
                selected={accountFilter}
                onSelect={setAccountFilter}
              />
            )}
            <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mt-1">
              {filtered.length} {filtered.length === 1 ? "project" : "projects"}
            </Text>
          </View>
        }
        ListEmptyComponent={
          search.length > 0 || statusFilter !== "all" || accountFilter !== "all" ? (
            <EmptyState title="No projects match" subtitle="Try adjusting your search or filters" icon="🔍" />
          ) : (
            <EmptyState
              title="No pending projects"
              subtitle="Tap '+ New Project' to create one, or wait for n8n to send videos"
              icon="🎞"
            />
          )
        }
        renderItem={({ item }) => (
          <ProjectRow
            project={item}
            onPress={() => navigation.navigate("ProjectDetail", { projectId: item.id })}
            onDelete={() => handleDelete(item.id)}
          />
        )}
      />
    </SafeAreaView>
  );
}
