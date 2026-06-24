import React, { useEffect, useCallback, useState, useMemo } from "react";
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
import SearchBar from "../../components/common/SearchBar";
import FilterChips, { FilterOption } from "../../components/common/FilterChips";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const STATUS_FILTERS: FilterOption[] = [
  { label: "All", value: "all" },
  { label: "Merged", value: "MERGED" },
  { label: "Uploading", value: "UPLOADING" },
  { label: "Done", value: "FULLY_UPLOADED" },
];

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
            <Text
              className="text-textPrimary font-semibold text-base"
              numberOfLines={1}
            >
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [accountFilter, setAccountFilter] = useState("all");
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchMergedVideos();
  }, []);

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchMergedVideos(true);
    setIsRefreshing(false);
  }, []);

  const accountOptions = useMemo(() => {
    const seen = new Map<string, string>();
    mergedVideos.forEach((p) => {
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
  }, [mergedVideos]);

  const statusCounts = useMemo(() => {
    const base =
      accountFilter === "all"
        ? mergedVideos
        : mergedVideos.filter((p) => p.account?.id === accountFilter);
    const c: Record<string, number> = { all: base.length };
    base.forEach((p) => {
      c[p.status] = (c[p.status] ?? 0) + 1;
    });
    return c;
  }, [mergedVideos, accountFilter]);

  const statusOptions = STATUS_FILTERS.map((f) => ({
    ...f,
    count: statusCounts[f.value] ?? 0,
  }));

  const filtered = useMemo(() => {
    let list = mergedVideos;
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
  }, [mergedVideos, accountFilter, statusFilter, search]);

  if (isLoading && mergedVideos.length === 0) {
    return <LoadingSpinner message="Loading videos..." />;
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pb-8 pt-2"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#6c63ff"
          />
        }
        ListHeaderComponent={
          <View className="gap-2 mb-3">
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
            <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mt-1">
              {filtered.length} {filtered.length === 1 ? "video" : "videos"}
            </Text>
          </View>
        }
        ListEmptyComponent={
          search.length > 0 || statusFilter !== "all" || accountFilter !== "all" ? (
            <EmptyState
              title="No videos match"
              subtitle="Try adjusting your search or filters"
              icon="🔍"
            />
          ) : (
            <EmptyState
              title="No merged videos yet"
              subtitle="Arrange and merge shot projects to see them here"
              icon="🎬"
            />
          )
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
