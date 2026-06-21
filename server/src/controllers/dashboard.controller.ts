import { Response } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest, ApiResponse } from "../types";

export async function getDashboardStats(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const userAccounts = await prisma.socialMediaAccount.findMany({
    where: { userId: req.user!.userId },
    select: { id: true },
  });
  const accountIds = userAccounts.map((a) => a.id);

  const [
    totalAccounts,
    pendingReviews,
    mergeQueue,
    mergedVideos,
    partiallyUploaded,
    fullyUploaded,
  ] = await Promise.all([
    prisma.socialMediaAccount.count({ where: { userId: req.user!.userId } }),
    prisma.project.count({
      where: {
        socialMediaAccountId: { in: accountIds },
        status: { in: ["PENDING_REVIEW", "SHOTS_ARRANGED"] },
      },
    }),
    prisma.project.count({
      where: {
        socialMediaAccountId: { in: accountIds },
        status: "MERGING",
      },
    }),
    prisma.project.count({
      where: {
        socialMediaAccountId: { in: accountIds },
        status: { in: ["MERGED", "UPLOADING", "FULLY_UPLOADED"] },
      },
    }),
    prisma.project.count({
      where: {
        socialMediaAccountId: { in: accountIds },
        status: "UPLOADING",
      },
    }),
    prisma.project.count({
      where: {
        socialMediaAccountId: { in: accountIds },
        status: "FULLY_UPLOADED",
      },
    }),
  ]);

  res.json({
    success: true,
    data: {
      totalAccounts,
      pendingReviews,
      mergeQueue,
      mergedVideos,
      partiallyUploaded,
      fullyUploaded,
    },
  });
}
