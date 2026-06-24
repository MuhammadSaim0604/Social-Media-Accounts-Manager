import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useProjectsStore } from "../../store/projects.store";
import { RootStackParamList } from "../../types";
import Card from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ShotCard from "../../components/shots/ShotCard";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "ProjectDetail">;

export default function ProjectDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { projectId } = route.params;
  const { selectedProject, isLoading, fetchProject } = useProjectsStore();
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchProject(projectId);
  }, [projectId]);

  async function handleRefresh() {
    setIsRefreshing(true);
    await fetchProject(projectId, true);
    setIsRefreshing(false);
  }

  if (isLoading && !selectedProject)
    return <LoadingSpinner message="Loading project..." />;
  if (!selectedProject) return null;

  const shots = (selectedProject.shots || []).sort(
    (a, b) => a.position - b.position
  );

  const canArrange = ["PENDING_REVIEW", "SHOTS_ARRANGED"].includes(
    selectedProject.status
  );

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-4 pb-10"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#6c63ff"
          />
        }
      >
        <Card className="mb-5">
          <Text className="text-textPrimary text-lg font-bold mb-1">
            {selectedProject.account?.name}
          </Text>
          <Text className="text-textMuted text-xs mb-3">
            {selectedProject.account?.niche}
          </Text>
          <View className="flex-row items-center justify-between">
            <Badge status={selectedProject.status} />
            <Text className="text-textMuted text-xs">
              {shots.length} shots •{" "}
              {new Date(selectedProject.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </Card>

        <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
          Shots (preview only — tap to play)
        </Text>

        <View className="gap-3 mb-6">
          {shots.map((shot, index) => (
            <ShotCard
              key={shot.id}
              shot={shot}
              index={index}
              showIndex
            />
          ))}
        </View>

        {canArrange && (
          <Button
            title="Arrange Shot Order →"
            size="lg"
            onPress={() =>
              navigation.navigate("ShotArrangement", { projectId })
            }
          />
        )}

        {selectedProject.status === "MERGING" && (
          <Card className="items-center py-4">
            <Text className="text-accent text-base font-semibold">
              ⚙️ Merging in progress...
            </Text>
            <Text className="text-textSecondary text-sm mt-1">
              This may take a few minutes
            </Text>
          </Card>
        )}

        {["MERGED", "UPLOADING", "FULLY_UPLOADED"].includes(
          selectedProject.status
        ) && (
          <Button
            title="View Merged Video →"
            variant="success"
            size="lg"
            onPress={() =>
              navigation.navigate("VideoDetail", { projectId })
            }
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
