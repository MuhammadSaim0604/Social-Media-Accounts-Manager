import { Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { prisma } from "../lib/prisma";
import { AuthRequest, ApiResponse, CreateAccountBody, UpdateAccountBody } from "../types";

export async function getAccounts(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const accounts = await prisma.socialMediaAccount.findMany({
    where: { userId: req.user!.userId },
    include: {
      platforms: true,
      _count: { select: { projects: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ success: true, data: accounts });
}

export async function getAccount(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const account = await prisma.socialMediaAccount.findFirst({
    where: { id: req.params.id as string, userId: req.user!.userId },
    include: {
      platforms: true,
      _count: { select: { projects: true } },
    },
  });

  if (!account) {
    res.status(404).json({ success: false, error: "Account not found" });
    return;
  }
  res.json({ success: true, data: account });
}

export async function createAccount(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const { name, niche, description } = req.body as CreateAccountBody;

  if (!name || !niche) {
    res.status(400).json({ success: false, error: "Name and niche required" });
    return;
  }

  const webhookToken = uuidv4();
  const account = await prisma.socialMediaAccount.create({
    data: {
      userId: req.user!.userId,
      name,
      niche,
      description: description || "",
      webhookToken,
    },
  });

  const baseUrl = process.env.BASE_URL || "http://localhost:3000";
  res.status(201).json({
    success: true,
    data: {
      ...account,
      webhookUrl: `${baseUrl}/api/webhook/${webhookToken}`,
    },
  });
}

export async function updateAccount(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const { name, niche, description } = req.body as UpdateAccountBody;

  const existing = await prisma.socialMediaAccount.findFirst({
    where: { id: req.params.id as string, userId: req.user!.userId },
  });

  if (!existing) {
    res.status(404).json({ success: false, error: "Account not found" });
    return;
  }

  const updated = await prisma.socialMediaAccount.update({
    where: { id: req.params.id as string },
    data: {
      ...(name && { name }),
      ...(niche && { niche }),
      ...(description !== undefined && { description }),
    },
  });

  res.json({ success: true, data: updated });
}

export async function deleteAccount(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const existing = await prisma.socialMediaAccount.findFirst({
    where: { id: req.params.id as string, userId: req.user!.userId },
  });

  if (!existing) {
    res.status(404).json({ success: false, error: "Account not found" });
    return;
  }

  await prisma.socialMediaAccount.delete({ where: { id: req.params.id as string } });
  res.json({ success: true, message: "Account deleted" });
}
