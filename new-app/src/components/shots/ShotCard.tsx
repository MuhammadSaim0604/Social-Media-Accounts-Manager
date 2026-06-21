import React, { useState, useRef } from "react";
import { View, Text, TouchableOpacity, Alert } from "react-native";
import { Video, ResizeMode } from "expo-av";
import { Shot } from "../../types";
import Card from "../common/Card";

interface ShotCardProps {
  shot: Shot;
  index: number;
  showIndex?: boolean;
}

export default function ShotCard({ shot, index, showIndex }: ShotCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const videoRef = useRef<Video>(null);

  async function togglePlay() {
    if (!videoRef.current) return;
    try {
      const status = await videoRef.current.getStatusAsync();
      if (status.isLoaded) {
        if (status.isPlaying) {
          await videoRef.current.pauseAsync();
          setIsPlaying(false);
        } else {
          await videoRef.current.playAsync();
          setIsPlaying(true);
        }
      }
    } catch {
      Alert.alert("Error", "Could not play video");
    }
  }

  return (
    <Card>
      <View className="flex-row items-center gap-2 mb-3">
        {showIndex && (
          <View className="w-6 h-6 bg-primary/20 rounded-full items-center justify-center">
            <Text className="text-primary text-xs font-bold">{index + 1}</Text>
          </View>
        )}
        <Text className="text-textSecondary text-xs flex-1 font-mono" numberOfLines={1}>
          {shot.videoUrl.split("/").pop() || `shot_${index + 1}.mp4`}
        </Text>
      </View>

      <View className="rounded-xl overflow-hidden bg-surfaceHigh mb-3" style={{ height: 180 }}>
        <Video
          ref={videoRef}
          source={{ uri: shot.videoUrl }}
          style={{ width: "100%", height: 180 }}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay={false}
          isLooping={false}
          onLoadStart={() => setIsLoading(true)}
          onLoad={() => setIsLoading(false)}
          onPlaybackStatusUpdate={(status) => {
            if (status.isLoaded) {
              setIsPlaying(status.isPlaying);
            }
          }}
        />
      </View>

      <TouchableOpacity
        onPress={togglePlay}
        activeOpacity={0.75}
        className="flex-row items-center justify-center gap-2 bg-surfaceHigh border border-border rounded-xl py-2.5"
      >
        <Text className="text-textPrimary text-sm font-medium">
          {isPlaying ? "⏸ Pause" : "▶ Play Shot"}
        </Text>
      </TouchableOpacity>
    </Card>
  );
}
