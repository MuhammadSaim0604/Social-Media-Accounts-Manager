import { Response } from "express";
import { prisma } from "../index";
import { AuthRequest, ApiResponse, CreatePlatformBody, UpdatePlatformBody } from "../types";

async function verifyAccountOwnership(
  accountId: string,
  userId: string
): Promise<boolean> {
  const account = await prisma.socialMediaAccount.findFirst({
    where: { id: accountId, userId },
  });
  return !!account;
}

export async function getPlatforms(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const owned = await verifyAccountOwnership(
    req.params.accountId,
    req.user!.userId
  );
  if (!owned) {
    res.status(404).json({ success: false, error: "Account not found" });
    return;
  }

  const platforms = await prisma.platformAccount.findMany({
    where: { socialMediaAccountId: req.params.accountId },
    orderBy: { createdAt: "asc" },
  });
  res.json({ success: true, data: platforms });
}

export async function addPlatform(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const owned = await verifyAccountOwnership(
    req.params.accountId,
    req.user!.userId
  );
  if (!owned) {
    res.status(404).json({ success: false, error: "Account not found" });
    return;
  }

  const { platform, username, credentials } = req.body as CreatePlatformBody;

  if (!platform) {
    res.status(400).json({ success: false, error: "Platform required" });
    return;
  }

  const created = await prisma.platformAccount.create({
    data: {
      socialMediaAccountId: req.params.accountId,
      platform,
      username: username || "",
      credentialsJson: JSON.stringify(credentials || {}),
    },
  });

  res.status(201).json({ success: true, data: created });
}

export async function updatePlatform(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const owned = await verifyAccountOwnership(
    req.params.accountId,
    req.user!.userId
  );
  if (!owned) {
    res.status(404).json({ success: false, error: "Account not found" });
    return;
  }

  const { username, credentials } = req.body as UpdatePlatformBody;

  const updated = await prisma.platformAccount.update({
    where: { id: req.params.platformId },
    data: {
      ...(username !== undefined && { username }),
      ...(credentials !== undefined && {
        credentialsJson: JSON.stringify(credentials),
      }),
    },
  });

  res.json({ success: true, data: updated });
}

export async function deletePlatform(
  req: AuthRequest,
  res: Response<ApiResponse>
): Promise<void> {
  const owned = await verifyAccountOwnership(
    req.params.accountId,
    req.user!.userId
  );
  if (!owned) {
    res.status(404).json({ success: false, error: "Account not found" });
    return;
  }

  await prisma.platformAccount.delete({ where: { id: req.params.platformId } });
  res.json({ success: true, message: "Platform deleted" });
}
