import path from "path";
import { Response, NextFunction } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest, ApiResponse, ReorderShotsBody } from "../types";
import { shotUploadMiddleware, SAM_SHOTS_DIR, ensureSamDirs } from "../services/upload.service";

export async function getProjects(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const { status, accountId } = req.query as {
    status?: string;
    accountId?: string;
  };

  const userAccounts = await prisma.socialMediaAccount.findMany({
    where: { userId: req.user!.userId },
    select: { id: true },
  });
  const accountIds = userAccounts.map((a) => a.id);

  const projects = await prisma.project.findMany({
    where: {
      socialMediaAccountId: { in: accountIds },
      ...(accountId && { socialMediaAccountId: accountId }),
      ...(status && { status }),
    },
    include: {
      shots: { orderBy: { position: "asc" } },
      account: { select: { id: true, name: true, niche: true } },
      _count: { select: { shots: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json({ success: true, data: projects });
}

export async function getPendingProjects(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const userAccounts = await prisma.socialMediaAccount.findMany({
    where: { userId: req.user!.userId },
    select: { id: true },
  });
  const accountIds = userAccounts.map((a) => a.id);

  const projects = await prisma.project.findMany({
    where: {
      socialMediaAccountId: { in: accountIds },
      status: { in: ["PENDING_REVIEW", "SHOTS_ARRANGED"] },
    },
    include: {
      shots: { orderBy: { position: "asc" } },
      account: { select: { id: true, name: true, niche: true } },
      _count: { select: { shots: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  res.json({ success: true, data: projects });
}

export async function getProject(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const project = await prisma.project.findFirst({
    where: {
      id: req.params.id as string,
      account: { userId: req.user!.userId },
    },
    include: {
      shots: { orderBy: { position: "asc" } },
      account: {
        select: {
          id: true,
          name: true,
          niche: true,
          platforms: true,
        },
      },
      uploadRecords: {
        include: {
          platformAccount: true,
        },
      },
    },
  });

  if (!project) {
    res.status(404).json({ success: false, error: "Project not found" });
    return;
  }

  res.json({ success: true, data: project });
}

export async function createProject(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const { accountId } = req.body as { accountId: string };

  if (!accountId) {
    res.status(400).json({ success: false, error: "accountId is required" });
    return;
  }

  const account = await prisma.socialMediaAccount.findFirst({
    where: { id: accountId, userId: req.user!.userId },
  });

  if (!account) {
    res.status(404).json({ success: false, error: "Account not found" });
    return;
  }

  const project = await prisma.project.create({
    data: {
      socialMediaAccountId: accountId,
      status: "PENDING_REVIEW",
    },
    include: {
      shots: true,
      account: { select: { id: true, name: true, niche: true } },
      _count: { select: { shots: true } },
    },
  });

  res.status(201).json({ success: true, data: project });
}

export async function uploadShotToProject(
  req: AuthRequest,
  res: Response<ApiResponse>,
  next: NextFunction
): Promise<void> {
  await ensureSamDirs();

  shotUploadMiddleware(req as any, res as any, async (err) => {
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
        status: { in: ["PENDING_REVIEW", "SHOTS_ARRANGED"] },
      },
      include: { shots: true },
    });

    if (!project) {
      res.status(404).json({ success: false, error: "Project not found or not editable" });
      return;
    }

    const baseUrl = process.env.BASE_URL || "http://localhost:3000";
    const videoUrl = `${baseUrl}/sam/shots/${file.filename}`;
    const nextPosition = project.shots.length;

    const shot = await prisma.shot.create({
      data: {
        projectId,
        videoUrl,
        position: nextPosition,
      },
    });

    await prisma.project.update({
      where: { id: projectId },
      data: { status: "PENDING_REVIEW" },
    });

    res.status(201).json({
      success: true,
      message: "Shot uploaded successfully",
      data: shot,
    });
  });
}

export async function deleteShot(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const { projectId, shotId } = req.params as { projectId: string; shotId: string };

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

  await prisma.shot.deleteMany({
    where: { id: shotId, projectId },
  });

  const remaining = await prisma.shot.findMany({
    where: { projectId },
    orderBy: { position: "asc" },
  });

  await Promise.all(
    remaining.map((s, i) =>
      prisma.shot.update({ where: { id: s.id }, data: { position: i } })
    )
  );

  res.json({ success: true, message: "Shot deleted" });
}

export async function reorderShots(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const { orderedShotIds } = req.body as ReorderShotsBody;

  if (!orderedShotIds || !Array.isArray(orderedShotIds)) {
    res.status(400).json({ success: false, error: "orderedShotIds array required" });
    return;
  }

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

  await Promise.all(
    orderedShotIds.map((shotId, index) =>
      prisma.shot.update({
        where: { id: shotId },
        data: { position: index },
      })
    )
  );

  await prisma.project.update({
    where: { id: req.params.projectId as string },
    data: { status: "SHOTS_ARRANGED" },
  });

  res.json({ success: true, message: "Shots reordered successfully" });
}

export async function deleteProject(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const project = await prisma.project.findFirst({
    where: {
      id: req.params.id as string,
      account: { userId: req.user!.userId },
    },
  });

  if (!project) {
    res.status(404).json({ success: false, error: "Project not found" });
    return;
  }

  await prisma.project.delete({ where: { id: req.params.id as string } });
  res.json({ success: true, message: "Project deleted" });
}
