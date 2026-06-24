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

export interface User {
  id: string;
  username: string;
  createdAt: string;
}

export interface PlatformAccount {
  id: string;
  socialMediaAccountId: string;
  platform: Platform;
  username: string;
  credentialsJson: string;
  createdAt: string;
  updatedAt: string;
}

export interface SocialMediaAccount {
  id: string;
  userId: string;
  name: string;
  niche: string;
  description: string;
  webhookToken: string;
  webhookUrl?: string;
  createdAt: string;
  updatedAt: string;
  platforms?: PlatformAccount[];
  _count?: { projects: number };
}

export interface Shot {
  id: string;
  projectId: string;
  videoUrl: string;
  position: number;
  createdAt: string;
}

export interface UploadRecord {
  id: string;
  projectId: string;
  platformAccountId: string;
  uploadedAt: string;
  platformAccount?: PlatformAccount;
}

export interface Project {
  id: string;
  socialMediaAccountId: string;
  status: ProjectStatus;
  mergedVideoPath: string;
  mergedVideoUrl: string;
  mergedVideoDuration: number;
  createdAt: string;
  updatedAt: string;
  shots?: Shot[];
  account?: Pick<SocialMediaAccount, "id" | "name" | "niche"> & {
    platforms?: PlatformAccount[];
  };
  uploadRecords?: UploadRecord[];
  _count?: { shots: number };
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

export interface LoginResponse {
  user: User;
  token: string;
}

export interface CreateAccountPayload {
  name: string;
  niche: string;
  description?: string;
}

export interface CreatePlatformPayload {
  platform: Platform;
  username?: string;
  credentials?: Record<string, string>;
}

export type RootStackParamList = {
  Login: undefined;
  Dashboard: undefined;
  AccountsList: undefined;
  CreateAccount: undefined;
  AccountDetail: { accountId: string };
  EditAccount: { accountId: string };
  PlatformsList: { accountId: string };
  AddPlatform: { accountId: string };
  PendingReviews: undefined;
  CreateProject: { accountId?: string; accountName?: string } | undefined;
  UploadProjectVideos: { projectId: string; accountName?: string };
  ProjectDetail: { projectId: string };
  ShotArrangement: { projectId: string };
  MergeConfirm: { projectId: string };
  VideoLibrary: undefined;
  VideoDetail: { projectId: string };
  AccountProjects: { accountId: string; accountName?: string };
  AllProjects: undefined;
};
