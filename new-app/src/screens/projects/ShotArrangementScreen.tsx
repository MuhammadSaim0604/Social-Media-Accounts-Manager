import React, { useEffect, useRef, useState } from "react";
import { View, Text, Alert, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import DraggableFlatList, {
  RenderItemParams,
  ScaleDecorator,
} from "react-native-draggable-flatlist";
import { Video, ResizeMode } from "expo-av";
import { useProjectsStore } from "../../store/projects.store";
import { RootStackParamList, Shot } from "../../types";
import Button from "../../components/common/Button";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "ShotArrangement">;

function DraggableShotCard({
  item,
  drag,
  isActive,
  index,
}: RenderItemParams<Shot> & { index: number }) {
  const videoRef = useRef<Video>(null);
  const [_isPlaying, setIsPlaying] = useState(false);

  // async function togglePlay() {
  //   if (!videoRef.current) return;
  //   try {
  //     const status = await videoRef.current.getStatusAsync();
  //     if (status.isLoaded) {
  //       if (status.isPlaying) {
  //         await videoRef.current.pauseAsync();
  //       } else {
  //         await videoRef.current.playAsync();
  //       }
  //     }
  //   } catch {}
  // }

  return (
    <ScaleDecorator activeScale={1.02}>
      <View
        className={`bg-surface border rounded-2xl mb-3 overflow-hidden ${
          isActive ? "border-primary" : "border-border"
        }`}
      >
        <TouchableOpacity
          onLongPress={drag}
          delayLongPress={150}
          activeOpacity={0.9}
          className={`flex-row items-center justify-between px-4 py-2.5 border-b ${
            isActive ? "bg-primary/10 border-primary/30" : "bg-surfaceHigh border-border"
          }`}
        >
          <View className="flex-row items-center gap-2 flex-1">
            <View className="w-6 h-6 bg-primary/20 rounded-full items-center justify-center">
              <Text className="text-primary text-xs font-bold">{index + 1}</Text>
            </View>
            <Text
              className="text-textSecondary text-xs font-mono flex-1"
              numberOfLines={1}
            >
              {item.videoUrl.split("/").pop() || `shot_${index + 1}.mp4`}
            </Text>
          </View>
          <View className="flex-row items-center gap-2 ml-2">
            <Text className="text-textMuted text-xs">Hold to drag</Text>
            <Text className="text-textSecondary text-base">☰</Text>
          </View>
        </TouchableOpacity>

        <View className="p-4 ">
          <View
            className="rounded-xl overflow-hidden bg-surfaceHigh mb-3"
            style={{ height: 200 }}
          >
            <Video
              ref={videoRef}
              source={{ uri: item.videoUrl }}
              style={{ width: "100%", height: 200 }}
              resizeMode={ResizeMode.CONTAIN}
              useNativeControls
              shouldPlay={false}
              isLooping={false}
              onPlaybackStatusUpdate={(status) => {
                if (status.isLoaded) setIsPlaying(status.isPlaying);
              }}
            />
          </View>

          {/* <TouchableOpacity
            onPress={togglePlay}
            activeOpacity={0.75}
            className="flex-row items-center justify-center gap-2 bg-surfaceHigh border border-border rounded-xl py-2.5"
          >
            <Text className="text-textPrimary text-sm font-medium">
              {isPlaying ? "⏸ Pause" : "▶ Play Shot"}
            </Text>
          </TouchableOpacity> */}
        </View>
      </View>
    </ScaleDecorator>
  );
}

export default function ShotArrangementScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { projectId } = route.params;
  const {
    selectedProject,
    arrangedShots,
    isLoading,
    fetchProject,
    setArrangedShots,
    saveArrangement,
  } = useProjectsStore();

  useEffect(() => {
    if (!selectedProject || selectedProject.id !== projectId) {
      fetchProject(projectId);
    }
  }, [projectId]);

  if (isLoading && !selectedProject)
    return <LoadingSpinner message="Loading shots..." />;

  async function handleConfirm() {
    try {
      await saveArrangement(projectId);
      navigation.navigate("MergeConfirm", { projectId });
    } catch (err: unknown) {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "Failed to save arrangement"
      );
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <View className="flex-1">
        <View className="px-4 pt-3 pb-1">
          <Text className="text-textSecondary text-sm">
            Long-press the top bar of any card to drag it into position.
          </Text>
        </View>

        <DraggableFlatList
          data={arrangedShots}
          keyExtractor={(item) => item.id}
          onDragEnd={({ data }) => setArrangedShots(data)}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: 170,
            paddingTop: 8,
          }}
          renderItem={(params) => (
            <DraggableShotCard
              {...params}
              index={params.getIndex() ?? 0}
            />
          )}
        />

        <View className="absolute bottom-6 left-4 right-4 gap-3 bg-bg">
          <Button
            title="Confirm Order & Continue →"
            size="lg"
            onPress={handleConfirm}
          />
          <Button
            title="← Back"
            variant="ghost"
            size="md"
            onPress={() => navigation.goBack()}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
