import { Response } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest, ApiResponse, ReorderShotsBody } from "../types";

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

export async function reorderShots(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const { orderedShotIds } = req.body as ReorderShotsBody;

  if (!orderedShotIds || !Array.isArray(orderedShotIds)) {
    res
      .status(400)
      .json({ success: false, error: "orderedShotIds array required" });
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
