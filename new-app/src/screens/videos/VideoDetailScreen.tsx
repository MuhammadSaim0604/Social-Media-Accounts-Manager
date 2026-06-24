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
import { useRoute, RouteProp } from "@react-navigation/native";
import { Video, ResizeMode } from "expo-av";
import * as MediaLibrary from "expo-media-library";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import { useVideosStore } from "../../store/videos.store";
import { useProjectsStore } from "../../store/projects.store";
import { useVideoCacheStore } from "../../store/videoCache.store";
import {
  SAM_CACHE_DIR,
  SAM_MERGED_UPLOADED_DIR,
  ensureDir,
  copyToSamDir,
} from "../../utils/samStorage";
import { RootStackParamList, PlatformAccount } from "../../types";
import Card from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import LoadingSpinner from "../../components/common/LoadingSpinner";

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
  const route = useRoute<Route>();
  const { projectId } = route.params;
  const {
    selectedVideo,
    isLoading,
    isUploading,
    fetchMergedVideo,
    uploadMergedVideo,
    markUploaded,
    unmarkUploaded,
  } = useVideosStore();
  const { pollMergeStatus } = useProjectsStore();
  const { getCachedUri, cacheVideo, isCaching, registerLocalCache } = useVideoCacheStore();

  const [isSaving, setIsSaving] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const stopPollingRef = useRef<(() => void) | null>(null);
  const videoRef = useRef<Video>(null);

  useEffect(() => {
    fetchMergedVideo(projectId);
  }, [projectId]);

  useEffect(() => {
    if (
      selectedVideo?.mergedVideoUrl &&
      selectedVideo.status === "MERGED" &&
      !getCachedUri(projectId) &&
      !isCaching(projectId)
    ) {
      cacheVideo(projectId, selectedVideo.mergedVideoUrl);
    }
  }, [selectedVideo?.mergedVideoUrl, selectedVideo?.status]);

  useEffect(() => {
    if (selectedVideo?.status === "MERGING") {
      setIsPolling(true);
      const stop = pollMergeStatus(projectId, () => {
        setIsPolling(false);
        fetchMergedVideo(projectId, true);
      });
      stopPollingRef.current = stop;
    }
    return () => stopPollingRef.current?.();
  }, [selectedVideo?.status]);

  async function handleRefresh() {
    setIsRefreshing(true);
    await fetchMergedVideo(projectId, true);
    setIsRefreshing(false);
  }

  async function handleSaveToGallery() {
    if (!selectedVideo?.mergedVideoUrl) return;

    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Please allow media library access to save videos.");
      return;
    }

    setIsSaving(true);
    try {
      const existingCachedUri = getCachedUri(projectId);
      let localUri: string;

      if (existingCachedUri) {
        const info = await FileSystem.getInfoAsync(existingCachedUri).catch(() => ({ exists: false }));
        localUri = info.exists
          ? existingCachedUri
          : await downloadToCache(selectedVideo.mergedVideoUrl);
      } else {
        localUri = await downloadToCache(selectedVideo.mergedVideoUrl);
      }

      await MediaLibrary.saveToLibraryAsync(localUri);
      Alert.alert("Saved!", "Video saved to your gallery.");
    } catch {
      Alert.alert("Error", "Failed to save video to gallery.");
    } finally {
      setIsSaving(false);
    }
  }

  async function downloadToCache(remoteUrl: string): Promise<string> {
    const samDest = `${SAM_CACHE_DIR}${projectId}.mp4`;
    const fallbackDest = `${FileSystem.cacheDirectory}${projectId}_sam.mp4`;

    const samDirOk = await ensureDir(SAM_CACHE_DIR);
    if (samDirOk) {
      try {
        const result = await FileSystem.downloadAsync(remoteUrl, samDest);
        if (result.status === 200) {
          registerLocalCache(projectId, samDest);
          return samDest;
        }
      } catch {}
    }

    const result = await FileSystem.downloadAsync(remoteUrl, fallbackDest);
    if (result.status !== 200) throw new Error("Download failed");
    registerLocalCache(projectId, fallbackDest);
    return fallbackDest;
  }

  async function handleReplaceVideo() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.status !== "granted") {
      Alert.alert("Permission needed", "Allow access to your media library.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      allowsMultipleSelection: false,
      quality: 1,
    });
    if (result.canceled || !result.assets || result.assets.length === 0) return;

    const asset = result.assets[0];
    const fileName = asset.fileName || `merged_${projectId}.mp4`;

    try {
      await uploadMergedVideo(projectId, asset.uri, fileName);

      copyToSamDir(asset.uri, SAM_MERGED_UPLOADED_DIR, fileName);

      const cachedUri = await copyToSamDir(asset.uri, SAM_CACHE_DIR, `${projectId}.mp4`);
      if (cachedUri) registerLocalCache(projectId, cachedUri);

      Alert.alert("Replaced!", "Video replaced and saved locally.");
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Upload failed");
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

  if (isLoading && !selectedVideo) return <LoadingSpinner message="Loading video..." />;
  if (!selectedVideo) return null;

  const uploadedIds = selectedVideo.uploadRecords?.map((r) => r.platformAccountId) ?? [];
  const platforms: PlatformAccount[] = selectedVideo.account?.platforms ?? [];
  const cachedUri = getCachedUri(projectId);
  const videoUri = cachedUri ?? selectedVideo.mergedVideoUrl;
  const isCachingNow = isCaching(projectId);
  const isStillMerging = selectedVideo.status === "MERGING" || isPolling;

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-10"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor="#6c63ff" />
        }
      >
        {isStillMerging ? (
          <View className="h-52 bg-surfaceHigh items-center justify-center">
            <ActivityIndicator size="large" color="#6c63ff" />
            <Text className="text-textSecondary text-sm mt-3">⚙️ Merging in progress...</Text>
          </View>
        ) : isUploading ? (
          <View className="h-52 bg-surfaceHigh items-center justify-center">
            <ActivityIndicator size="large" color="#6c63ff" />
            <Text className="text-textSecondary text-sm mt-3">⬆️ Uploading video…</Text>
          </View>
        ) : videoUri ? (
          <View>
            <Video
              ref={videoRef}
              source={{ uri: videoUri }}
              style={{ width: "100%", height: 220 }}
              useNativeControls
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay={false}
            />
            {isCachingNow && (
              <View className="absolute bottom-2 right-2 flex-row items-center gap-1 bg-black/50 px-2 py-1 rounded-full">
                <ActivityIndicator size="small" color="#fff" />
                <Text className="text-white text-xs">Caching…</Text>
              </View>
            )}
            {cachedUri && !isCachingNow && (
              <View className="absolute bottom-2 right-2 bg-black/50 px-2 py-1 rounded-full">
                <Text className="text-white text-xs">⚡ Cached</Text>
              </View>
            )}
          </View>
        ) : (
          <View className="h-52 bg-surfaceHigh items-center justify-center">
            <Text className="text-textMuted text-sm">No video yet</Text>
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

          {!isStillMerging && videoUri && (
            <Button
              title={isSaving ? "Saving..." : "💾 Save to Gallery"}
              variant="secondary"
              onPress={handleSaveToGallery}
              loading={isSaving}
              className="mb-3"
            />
          )}

          {!isStillMerging && videoUri && (
            <Button
              title={isUploading ? "Uploading…" : "🔄 Replace with New Video"}
              variant="secondary"
              onPress={handleReplaceVideo}
              loading={isUploading}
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
                        <Text className="text-xl">{PLATFORM_ICONS[p.platform] || "🌐"}</Text>
                        <View className="flex-1">
                          <Text className="text-textPrimary font-medium">{p.platform}</Text>
                          {p.username ? (
                            <Text className="text-textMuted text-xs">@{p.username}</Text>
                          ) : null}
                        </View>
                        <View
                          className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                            uploaded ? "bg-success border-success" : "border-border"
                          }`}
                        >
                          {uploaded && (
                            <Text className="text-white text-xs font-bold">✓</Text>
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
