import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRoute, RouteProp, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Video, ResizeMode } from "expo-av";
import * as MediaLibrary from "expo-media-library";
import * as FileSystem from "expo-file-system/legacy";
import { useVideosStore } from "../../store/videos.store";
import { useProjectsStore } from "../../store/projects.store";
import { RootStackParamList, PlatformAccount } from "../../types";
import Card from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "VideoDetail">;

const PLATFORM_ICONS: Record<string, string> = {
  YOUTUBE: "▶️",
  TIKTOK: "🎵",
  INSTAGRAM: "📸",
  FACEBOOK: "👤",
  X: "✖️",
  OTHER: "🌐",
};

export default function VideoDetailScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { projectId } = route.params;
  const { selectedVideo, isLoading, fetchMergedVideo, markUploaded, unmarkUploaded } =
    useVideosStore();
  const { isMerging, pollMergeStatus } = useProjectsStore();

  const [isSaving, setIsSaving] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const stopPollingRef = useRef<(() => void) | null>(null);
  const videoRef = useRef<Video>(null);

  useEffect(() => {
    fetchMergedVideo(projectId);
  }, [projectId]);

  useEffect(() => {
    if (selectedVideo?.status === "MERGING") {
      setIsPolling(true);
      const stop = pollMergeStatus(projectId, () => {
        setIsPolling(false);
        fetchMergedVideo(projectId);
      });
      stopPollingRef.current = stop;
    }
    return () => {
      stopPollingRef.current?.();
    };
  }, [selectedVideo?.status]);

  if (isLoading && !selectedVideo)
    return <LoadingSpinner message="Loading video..." />;
  if (!selectedVideo) return null;

  const uploadedIds =
    selectedVideo.uploadRecords?.map((r) => r.platformAccountId) ?? [];
  const platforms: PlatformAccount[] =
    selectedVideo.account?.platforms ?? [];

  async function handleSaveToGallery() {
    if (!selectedVideo?.mergedVideoUrl) return;
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow access to save videos.");
      return;
    }
    setIsSaving(true);
    try {
      const filename = `merged_${projectId}.mp4`;
      const localUri = `${FileSystem.cacheDirectory}${filename}`;
      await FileSystem.downloadAsync(selectedVideo.mergedVideoUrl, localUri);
      await MediaLibrary.saveToLibraryAsync(localUri);
      Alert.alert("Saved! 📱", "Video saved to your gallery.");
    } catch (err) {
      Alert.alert("Error", "Failed to save video to gallery.");
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleUpload(platform: PlatformAccount) {
    const isUploaded = uploadedIds.includes(platform.id);
    try {
      if (isUploaded) {
        await unmarkUploaded(projectId, platform.id);
      } else {
        await markUploaded(projectId, platform.id);
      }
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to update");
    }
  }

  const isStillMerging =
    selectedVideo.status === "MERGING" || isPolling;

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-10"
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => fetchMergedVideo(projectId)}
            tintColor="#6c63ff"
          />
        }
      >
        {isStillMerging ? (
          <View className="h-52 bg-surfaceHigh items-center justify-center">
            <ActivityIndicator size="large" color="#6c63ff" />
            <Text className="text-textSecondary text-sm mt-3">
              ⚙️ Merging in progress...
            </Text>
          </View>
        ) : selectedVideo.mergedVideoUrl ? (
          <Video
            ref={videoRef}
            source={{ uri: selectedVideo.mergedVideoUrl }}
            style={{ width: "100%", height: 220 }}
            useNativeControls
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay={false}
          />
        ) : (
          <View className="h-52 bg-surfaceHigh items-center justify-center">
            <Text className="text-textMuted text-sm">No video available</Text>
          </View>
        )}

        <View className="px-4 pt-4">
          <Card className="mb-4">
            <Text className="text-textPrimary font-bold text-base">
              {selectedVideo.account?.name}
            </Text>
            <Text className="text-textMuted text-xs mt-0.5 mb-3">
              {selectedVideo.account?.niche}
            </Text>
            <Badge status={selectedVideo.status} />
          </Card>

          {!isStillMerging && selectedVideo.mergedVideoUrl && (
            <Button
              title={isSaving ? "Saving..." : "💾 Save to Gallery"}
              variant="secondary"
              onPress={handleSaveToGallery}
              loading={isSaving}
              className="mb-4"
            />
          )}

          {platforms.length > 0 && (
            <>
              <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
                Upload Tracking
              </Text>
              <View className="gap-2 mb-4">
                {platforms.map((p) => {
                  const uploaded = uploadedIds.includes(p.id);
                  return (
                    <TouchableOpacity
                      key={p.id}
                      onPress={() => toggleUpload(p)}
                      activeOpacity={0.75}
                    >
                      <Card
                        className={`flex-row items-center gap-3 ${
                          uploaded ? "border-success/40 bg-success/5" : ""
                        }`}
                      >
                        <Text className="text-xl">
                          {PLATFORM_ICONS[p.platform] || "🌐"}
                        </Text>
                        <View className="flex-1">
                          <Text className="text-textPrimary font-medium">
                            {p.platform}
                          </Text>
                          {p.username ? (
                            <Text className="text-textMuted text-xs">
                              @{p.username}
                            </Text>
                          ) : null}
                        </View>
                        <View
                          className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                            uploaded
                              ? "bg-success border-success"
                              : "border-border"
                          }`}
                        >
                          {uploaded && (
                            <Text className="text-white text-xs font-bold">
                              ✓
                            </Text>
                          )}
                        </View>
                      </Card>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
