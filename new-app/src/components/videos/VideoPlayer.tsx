import React, { useRef, useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Video, ResizeMode, AVPlaybackStatus } from "expo-av";

interface VideoPlayerProps {
  uri: string;
  height?: number;
}

export default function VideoPlayer({ uri, height = 220 }: VideoPlayerProps) {
  const videoRef = useRef<Video>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);

  function onStatusUpdate(status: AVPlaybackStatus) {
    if (status.isLoaded) {
      setIsPlaying(status.isPlaying);
      setPosition(status.positionMillis ?? 0);
      setDuration(status.durationMillis ?? 0);
    }
  }

  function formatTime(ms: number) {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  async function togglePlay() {
    if (!videoRef.current) return;
    const status = await videoRef.current.getStatusAsync();
    if (status.isLoaded) {
      if (status.isPlaying) {
        await videoRef.current.pauseAsync();
      } else {
        await videoRef.current.playAsync();
      }
    }
  }

  return (
    <View className="bg-black rounded-xl overflow-hidden">
      <Video
        ref={videoRef}
        source={{ uri }}
        style={{ width: "100%", height }}
        resizeMode={ResizeMode.CONTAIN}
        shouldPlay={false}
        isLooping={false}
        onPlaybackStatusUpdate={onStatusUpdate}
        useNativeControls
      />
      {duration > 0 && (
        <View className="flex-row items-center justify-between px-3 py-2 bg-surface">
          <Text className="text-textMuted text-xs">
            {formatTime(position)} / {formatTime(duration)}
          </Text>
          <TouchableOpacity
            onPress={togglePlay}
            className="bg-surfaceHigh px-3 py-1 rounded-lg"
          >
            <Text className="text-textPrimary text-xs font-medium">
              {isPlaying ? "⏸ Pause" : "▶ Play"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
