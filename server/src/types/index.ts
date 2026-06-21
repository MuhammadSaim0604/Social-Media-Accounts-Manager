import { Request } from "express";

export type ProjectStatus =
  | "PENDING_REVIEW"
  | "SHOTS_ARRANGED"
  | "MERGE_REQUESTED"
  | "MERGING"
  | "MERGED"
  | "UPLOADING"
  | "FULLY_UPLOADED";

export type Platform =
  | "YOUTUBE"
  | "TIKTOK"
  | "INSTAGRAM"
  | "FACEBOOK"
  | "X"
  | "OTHER";

export interface AuthPayload {
  userId: string;
  username: string;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

export interface WebhookPayload {
  account_id: string;
  videos: string[] | { video_url: string }[];
}

export interface CreateAccountBody {
  name: string;
  niche: string;
  description?: string;
}

export interface UpdateAccountBody {
  name?: string;
  niche?: string;
  description?: string;
}

export interface CreatePlatformBody {
  platform: Platform;
  username?: string;
  credentials?: Record<string, string>;
}

export interface UpdatePlatformBody {
  username?: string;
  credentials?: Record<string, string>;
}

export interface ReorderShotsBody {
  orderedShotIds: string[];
}

export interface MergeRequestBody {
  projectId: string;
}

export interface DashboardStats {
  totalAccounts: number;
  pendingReviews: number;
  mergeQueue: number;
  mergedVideos: number;
  partiallyUploaded: number;
  fullyUploaded: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}
