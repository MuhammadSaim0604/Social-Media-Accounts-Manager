import React from "react";
import { View, Text } from "react-native";
import { ProjectStatus } from "../../types";

interface BadgeProps {
  status: ProjectStatus | string;
  className?: string;
}

const statusConfig: Record<string, { label: string; classes: string }> = {
  PENDING_REVIEW: { label: "Pending Review", classes: "bg-warning/20 text-warning" },
  SHOTS_ARRANGED: { label: "Arranged", classes: "bg-primary/20 text-primary" },
  MERGE_REQUESTED: { label: "Merge Requested", classes: "bg-primary/20 text-primary" },
  MERGING: { label: "Merging...", classes: "bg-accent/20 text-accent" },
  MERGED: { label: "Merged", classes: "bg-success/20 text-success" },
  UPLOADING: { label: "Uploading", classes: "bg-warning/20 text-warning" },
  FULLY_UPLOADED: { label: "Fully Uploaded", classes: "bg-success/20 text-success" },
};

export default function Badge({ status, className }: BadgeProps) {
  const config = statusConfig[status] || { label: status, classes: "bg-surfaceHigh text-textSecondary" };
  return (
    <View className={`px-2 py-1 rounded-lg self-start ${config.classes} ${className || ""}`}>
      <Text className={`text-xs font-semibold ${config.classes.split(" ").slice(1).join(" ")}`}>
        {config.label}
      </Text>
    </View>
  );
}
