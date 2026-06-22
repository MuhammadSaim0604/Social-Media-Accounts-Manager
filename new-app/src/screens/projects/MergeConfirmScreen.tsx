import React, { useEffect, useRef } from "react";
import { View, Text, ScrollView, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useProjectsStore } from "../../store/projects.store";
import { RootStackParamList, Project } from "../../types";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "MergeConfirm">;

export default function MergeConfirmScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { projectId } = route.params;
  const {
    selectedProject,
    arrangedShots,
    isMerging,
    error,
    requestMerge,
    pollMergeStatus,
    clearError,
  } = useProjectsStore();

  const stopPollingRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      stopPollingRef.current?.();
    };
  }, []);

  async function handleMerge() {
    clearError();
    try {
      await requestMerge(projectId);
      const stop = pollMergeStatus(projectId, (_project: Project) => {
        Alert.alert(
          "Merge Complete! 🎉",
          "Your video has been merged successfully.",
          [
            {
              text: "View Video",
              onPress: () => {
                navigation.navigate("VideoDetail", { projectId });
              },
            },
          ]
        );
      });
      stopPollingRef.current = stop;
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Merge failed");
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="px-4 py-6 pb-10"
      >
        <Card className="mb-5">
          <Text className="text-textPrimary font-bold text-base mb-1">
            {selectedProject?.account?.name}
          </Text>
          <Text className="text-textMuted text-xs">
            {arrangedShots.length} shots will be merged in this order
          </Text>
        </Card>

        <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
          Final Order
        </Text>

        <View className="gap-2 mb-8">
          {arrangedShots.map((shot, index) => (
            <Card key={shot.id} className="flex-row items-center gap-3 py-3">
              <View className="w-7 h-7 bg-primary/20 rounded-full items-center justify-center">
                <Text className="text-primary text-xs font-bold">{index + 1}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-textSecondary text-xs font-mono" numberOfLines={1}>
                  {shot.videoUrl.split("/").pop() || `Shot ${index + 1}`}
                </Text>
              </View>
            </Card>
          ))}
        </View>

        {error ? (
          <Card className="mb-4 border-danger/30 bg-danger/10">
            <Text className="text-danger text-sm">{error}</Text>
          </Card>
        ) : null}

        {isMerging ? (
          <Card className="items-center py-6 mb-4">
            <Text className="text-accent text-xl mb-2">⚙️</Text>
            <Text className="text-textPrimary font-semibold">
              Merging your video...
            </Text>
            <Text className="text-textSecondary text-sm mt-1 text-center">
              Downloading shots and running FFmpeg.{"\n"}This may take a few
              minutes.
            </Text>
          </Card>
        ) : (
          <View className="gap-3">
            <Button
              title="🎬 Merge Video"
              size="lg"
              onPress={handleMerge}
              loading={isMerging}
            />
            <Button
              title="← Re-arrange"
              variant="ghost"
              size="md"
              onPress={() => navigation.goBack()}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
