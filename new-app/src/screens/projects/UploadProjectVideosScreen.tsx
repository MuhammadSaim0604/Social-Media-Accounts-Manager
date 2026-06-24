import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import { useProjectsStore } from "../../store/projects.store";
import { useVideosStore } from "../../store/videos.store";
import { useVideoCacheStore } from "../../store/videoCache.store";
import { copyToSamDir, SAM_SHOTS_DIR, SAM_MERGED_UPLOADED_DIR, SAM_CACHE_DIR } from "../../utils/samStorage";
import { RootStackParamList, Shot } from "../../types";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "UploadProjectVideos">;

type UploadMode = "shots" | "merged";

export default function UploadProjectVideosScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { projectId, accountName } = route.params;

  const { selectedProject, isLoading, isUploading: isShotUploading, fetchProject, uploadShot, deleteShot } =
    useProjectsStore();
  const { isUploading: isMergedUploading, uploadMergedVideo } = useVideosStore();
  const { registerLocalCache } = useVideoCacheStore();

  const [mode, setMode] = useState<UploadMode>("shots");
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [localQueue, setLocalQueue] = useState<{ uri: string; name: string }[]>([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const [mergedUploaded, setMergedUploaded] = useState(false);

  const isAnyUploading = isShotUploading || isProcessingQueue || isMergedUploading;

  useEffect(() => {
    fetchProject(projectId, true);
  }, [projectId]);

  const shots: Shot[] = (selectedProject?.shots || []).sort(
    (a, b) => a.position - b.position
  );

  function handleModeChange(newMode: UploadMode) {
    if (isAnyUploading) return;
    if (newMode === "merged" && shots.length > 0) {
      Alert.alert(
        "Switch Mode?",
        "You have uploaded shots. Switching to merged video mode means you'll upload a single finished video instead of using the shots.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Switch", onPress: () => setMode(newMode) },
        ]
      );
      return;
    }
    setMode(newMode);
  }

  async function handlePickShots() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.status !== "granted") {
      Alert.alert("Permission needed", "Allow access to your media library to pick videos.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      allowsMultipleSelection: true,
      quality: 1,
      videoMaxDuration: 600,
    });
    if (result.canceled || !result.assets || result.assets.length === 0) return;

    const picked = result.assets.map((a, i) => ({
      uri: a.uri,
      name: a.fileName || `shot_${Date.now()}_${i}.mp4`,
    }));
    setLocalQueue((prev) => [...prev, ...picked]);
    await processQueue([...localQueue, ...picked]);
  }

  async function processQueue(queue: { uri: string; name: string }[]) {
    if (isProcessingQueue || queue.length === 0) return;
    setIsProcessingQueue(true);
    const toUpload = [...queue];
    setLocalQueue([]);

    for (let i = 0; i < toUpload.length; i++) {
      setUploadingIndex(i);
      try {
        await uploadShot(projectId, toUpload[i].uri, toUpload[i].name);
        copyToSamDir(toUpload[i].uri, SAM_SHOTS_DIR, toUpload[i].name);
      } catch {
        Alert.alert("Upload Failed", `Failed to upload shot ${i + 1}. You can try again.`);
      }
    }

    setUploadingIndex(null);
    setIsProcessingQueue(false);
    fetchProject(projectId, true);
  }

  async function handleDeleteShot(shotId: string) {
    Alert.alert("Delete Shot", "Remove this shot from the project?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteShot(projectId, shotId);
          } catch {
            Alert.alert("Error", "Failed to delete shot");
          }
        },
      },
    ]);
  }

  async function handlePickMergedVideo() {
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

      setMergedUploaded(true);
      Alert.alert("Uploaded!", "Merged video uploaded and saved locally.");
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Upload failed");
    }
  }

  function handleContinueShots() {
    if (shots.length === 0) {
      Alert.alert("No Shots", "Upload at least one shot before continuing.");
      return;
    }
    navigation.navigate("ProjectDetail", { projectId });
  }

  function handleViewProject() {
    navigation.navigate("VideoDetail", { projectId });
  }

  if (isLoading && !selectedProject) {
    return <LoadingSpinner message="Loading project..." />;
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-4 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Card className="mb-4">
          <Text className="text-textPrimary font-bold text-base">
            {accountName ?? selectedProject?.account?.name ?? "New Project"}
          </Text>
          <Text className="text-textMuted text-xs mt-1">
            Choose how to add video content for this project
          </Text>
        </Card>

        <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
          Upload Mode
        </Text>
        <View className="flex-row gap-3 mb-5">
          <TouchableOpacity
            className="flex-1"
            activeOpacity={0.75}
            onPress={() => handleModeChange("shots")}
            disabled={isAnyUploading}
          >
            <Card
              className={`items-center py-4 gap-1 ${
                mode === "shots" ? "border-accent bg-accent/5" : ""
              }`}
            >
              <Text className="text-2xl">🎬</Text>
              <Text
                className={`font-semibold text-sm ${
                  mode === "shots" ? "text-accent" : "text-textPrimary"
                }`}
              >
                Upload Shots
              </Text>
              <Text className="text-textMuted text-xs text-center">
                Multiple clips, merge later
              </Text>
            </Card>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1"
            activeOpacity={0.75}
            onPress={() => handleModeChange("merged")}
            disabled={isAnyUploading}
          >
            <Card
              className={`items-center py-4 gap-1 ${
                mode === "merged" ? "border-primary bg-primary/5" : ""
              }`}
            >
              <Text className="text-2xl">📦</Text>
              <Text
                className={`font-semibold text-sm ${
                  mode === "merged" ? "text-primary" : "text-textPrimary"
                }`}
              >
                Upload Merged
              </Text>
              <Text className="text-textMuted text-xs text-center">
                Final video, ready to post
              </Text>
            </Card>
          </TouchableOpacity>
        </View>

        {mode === "shots" && (
          <>
            <Button
              title={isAnyUploading ? "Uploading…" : "📂 Pick Videos from Phone"}
              variant="secondary"
              onPress={handlePickShots}
              loading={isAnyUploading}
              className="mb-4"
            />

            {isAnyUploading && uploadingIndex !== null && (
              <View className="flex-row items-center gap-2 bg-surfaceHigh border border-border rounded-xl px-4 py-3 mb-4">
                <ActivityIndicator size="small" color="#6c63ff" />
                <Text className="text-textSecondary text-sm">
                  Uploading shot {uploadingIndex + 1}…
                </Text>
              </View>
            )}

            {shots.length > 0 && (
              <>
                <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
                  Uploaded Shots ({shots.length})
                </Text>
                <View className="gap-3 mb-6">
                  {shots.map((shot, index) => (
                    <Card key={shot.id} className="flex-row items-center gap-3">
                      <View className="w-8 h-8 rounded-full bg-accent/20 items-center justify-center">
                        <Text className="text-accent font-bold text-sm">{index + 1}</Text>
                      </View>
                      <View className="flex-1">
                        <Text className="text-textPrimary text-sm" numberOfLines={1}>
                          Shot {index + 1}
                        </Text>
                        <Text className="text-textMuted text-xs mt-0.5" numberOfLines={1}>
                          {shot.videoUrl.split("/").pop()}
                        </Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => handleDeleteShot(shot.id)}
                        hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
                      >
                        <Text className="text-danger text-sm">🗑</Text>
                      </TouchableOpacity>
                    </Card>
                  ))}
                </View>
              </>
            )}

            {shots.length > 0 && !isAnyUploading && (
              <Button
                title="Continue to Arrange Shots →"
                size="lg"
                onPress={handleContinueShots}
              />
            )}
          </>
        )}

        {mode === "merged" && (
          <>
            {mergedUploaded ? (
              <Card className="items-center py-6 mb-4">
                <Text className="text-4xl mb-3">✅</Text>
                <Text className="text-textPrimary font-semibold text-base mb-1">
                  Video Uploaded
                </Text>
                <Text className="text-textMuted text-sm text-center">
                  Saved to server and your local SAM folder.
                </Text>
              </Card>
            ) : (
              <Card className="mb-4">
                <Text className="text-textPrimary font-semibold mb-1">
                  Upload a Finished Video
                </Text>
                <Text className="text-textMuted text-xs mb-4">
                  Pick a single fully merged .mp4 from your phone. It will be uploaded to the server and saved locally in SAM/merged_uploaded/ for offline access.
                </Text>
                <Button
                  title={isMergedUploading ? "Uploading…" : "📦 Pick Merged Video"}
                  variant="secondary"
                  onPress={handlePickMergedVideo}
                  loading={isMergedUploading}
                />
              </Card>
            )}

            {isMergedUploading && (
              <View className="flex-row items-center gap-2 bg-surfaceHigh border border-border rounded-xl px-4 py-3 mb-4">
                <ActivityIndicator size="small" color="#6c63ff" />
                <Text className="text-textSecondary text-sm">Uploading merged video…</Text>
              </View>
            )}

            {mergedUploaded && (
              <Button
                title="View Video →"
                size="lg"
                onPress={handleViewProject}
              />
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
