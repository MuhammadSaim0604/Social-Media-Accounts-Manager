import { Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest, ApiResponse } from "../types";
import { mergeVideos } from "../services/merge.service";
import { mergedUploadMiddleware, ensureSamDirs } from "../services/upload.service";

export async function getMergedVideos(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const userAccounts = await prisma.socialMediaAccount.findMany({
    where: { userId: req.user!.userId },
    select: { id: true },
  });
  const accountIds = userAccounts.map((a) => a.id);

  const videos = await prisma.project.findMany({
    where: {
      socialMediaAccountId: { in: accountIds },
      status: { in: ["MERGED", "UPLOADING", "FULLY_UPLOADED"] },
    },
    include: {
      account: { select: { id: true, name: true, niche: true } },
      uploadRecords: { include: { platformAccount: true } },
      _count: { select: { shots: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  res.json({ success: true, data: videos });
}

export async function getMergedVideo(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const project = await prisma.project.findFirst({
    where: {
      id: req.params.projectId as string,
      account: { userId: req.user!.userId },
    },
    include: {
      account: { select: { id: true, name: true, niche: true, platforms: true } },
      uploadRecords: { include: { platformAccount: true } },
      shots: { orderBy: { position: "asc" } },
    },
  });

  if (!project) {
    res.status(404).json({ success: false, error: "Video not found" });
    return;
  }

  res.json({ success: true, data: project });
}

export async function requestMerge(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const project = await prisma.project.findFirst({
    where: {
      id: req.params.projectId as string,
      account: { userId: req.user!.userId },
    },
    include: { shots: { orderBy: { position: "asc" } } },
  });

  if (!project) {
    res.status(404).json({ success: false, error: "Project not found" });
    return;
  }

  if (!["PENDING_REVIEW", "SHOTS_ARRANGED"].includes(project.status)) {
    res.status(400).json({ success: false, error: `Cannot merge project in status: ${project.status}` });
    return;
  }

  if (project.shots.length === 0) {
    res.status(400).json({ success: false, error: "No shots to merge" });
    return;
  }

  await prisma.project.update({
    where: { id: project.id },
    data: { status: "MERGING" },
  });

  res.json({ success: true, message: "Merge started. Check status for completion." });

  mergeVideos(project.id, project.shots.map((s) => s.videoUrl)).catch((err) => {
    console.error("[Merge Error]", err);
    prisma.project
      .update({ where: { id: project.id }, data: { status: "SHOTS_ARRANGED" } })
      .catch(console.error);
  });
}

export async function getMergeStatus(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const project = await prisma.project.findFirst({
    where: {
      id: req.params.projectId as string,
      account: { userId: req.user!.userId },
    },
    select: {
      id: true,
      status: true,
      mergedVideoUrl: true,
      mergedVideoDuration: true,
      updatedAt: true,
    },
  });

  if (!project) {
    res.status(404).json({ success: false, error: "Project not found" });
    return;
  }

  res.json({ success: true, data: project });
}

export async function uploadMergedVideo(
  req: AuthRequest,
  res: Response<ApiResponse>,
  next: NextFunction
): Promise<void> {
  await ensureSamDirs();

  mergedUploadMiddleware(req as any, res as any, async (err) => {
    if (err) {
      res.status(400).json({ success: false, error: err.message });
      return;
    }

    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) {
      res.status(400).json({ success: false, error: "No video file uploaded" });
      return;
    }

    const { projectId } = req.params as { projectId: string };

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        account: { userId: req.user!.userId },
      },
    });

    if (!project) {
      res.status(404).json({ success: false, error: "Project not found" });
      return;
    }

    const baseUrl = process.env.BASE_URL || "http://localhost:3000";
    const mergedVideoUrl = `${baseUrl}/sam/merged/${file.filename}`;

    const updated = await prisma.project.update({
      where: { id: projectId },
      data: {
        status: "MERGED",
        mergedVideoPath: file.path,
        mergedVideoUrl,
      },
      include: {
        account: { select: { id: true, name: true, niche: true, platforms: true } },
        uploadRecords: { include: { platformAccount: true } },
        shots: { orderBy: { position: "asc" } },
      },
    });

    res.status(200).json({
      success: true,
      message: "Merged video uploaded successfully",
      data: updated,
    });
  });
}

export async function addUploadRecord(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const { platformAccountId } = req.body as { platformAccountId: string };

  const project = await prisma.project.findFirst({
    where: {
      id: req.params.projectId as string,
      account: { userId: req.user!.userId },
    },
    include: {
      account: { include: { platforms: true } },
      uploadRecords: true,
    },
  });

  if (!project) {
    res.status(404).json({ success: false, error: "Project not found" });
    return;
  }

  if (!["MERGED", "UPLOADING", "FULLY_UPLOADED"].includes(project.status)) {
    res.status(400).json({ success: false, error: "Video not yet merged" });
    return;
  }

  await prisma.uploadRecord.upsert({
    where: {
      projectId_platformAccountId: { projectId: project.id, platformAccountId },
    },
    create: { projectId: project.id, platformAccountId },
    update: { uploadedAt: new Date() },
  });

  const allPlatformIds = project.account.platforms.map((p) => p.id);
  const uploadedIds = [
    ...project.uploadRecords.map((r) => r.platformAccountId),
    platformAccountId,
  ];
  const allUploaded = allPlatformIds.every((id) => uploadedIds.includes(id));

  await prisma.project.update({
    where: { id: project.id },
    data: { status: allUploaded ? "FULLY_UPLOADED" : "UPLOADING" },
  });

  res.json({ success: true, message: "Upload recorded" });
}

export async function removeUploadRecord(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const project = await prisma.project.findFirst({
    where: {
      id: req.params.projectId as string,
      account: { userId: req.user!.userId },
    },
  });

  if (!project) {
    res.status(404).json({ success: false, error: "Project not found" });
    return;
  }

  await prisma.uploadRecord.deleteMany({
    where: {
      projectId: project.id,
      platformAccountId: req.params.platformId as string,
    },
  });

  const remaining = await prisma.uploadRecord.count({
    where: { projectId: project.id },
  });

  await prisma.project.update({
    where: { id: project.id },
    data: { status: remaining > 0 ? "UPLOADING" : "MERGED" },
  });

  res.json({ success: true, message: "Upload record removed" });
}
