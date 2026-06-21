import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { ApiResponse, WebhookPayload } from "../types";

export async function handleWebhook(
  req: Request,
  res: Response<ApiResponse>
): Promise<void> {
  const webhookToken = req.params.webhookToken as string;
  const body = req.body as WebhookPayload;

  const account = await prisma.socialMediaAccount.findUnique({
    where: { webhookToken },
  });

  if (!account) {
    res.status(404).json({ success: false, error: "Invalid webhook token" });
    return;
  }

  const rawVideos = body.videos;
  if (!rawVideos || !Array.isArray(rawVideos) || rawVideos.length === 0) {
    res.status(400).json({ success: false, error: "No videos provided" });
    return;
  }

  const videoUrls: string[] = rawVideos.map((v) =>
    typeof v === "string" ? v : v.video_url
  );

  const project = await prisma.project.create({
    data: {
      socialMediaAccountId: account.id,
      status: "PENDING_REVIEW",
      shots: {
        create: videoUrls.map((url, index) => ({
          videoUrl: url,
          position: index,
        })),
      },
    },
    include: { shots: true },
  });

  res.status(201).json({
    success: true,
    message: "Project created successfully",
    data: { projectId: project.id, shotCount: project.shots.length },
  });
}
