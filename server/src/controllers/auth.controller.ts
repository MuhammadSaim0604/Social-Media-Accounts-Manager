import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";
import { signToken } from "../utils/jwt";
import { ApiResponse } from "../types";

const SALT_ROUNDS = 10;

export async function register(
  req: Request,
  res: Response<ApiResponse>
): Promise<void> {
  const { username, password } = req.body as {
    username: string;
    password: string;
  };

  if (!username || !password) {
    res
      .status(400)
      .json({ success: false, error: "Username and password required" });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    res.status(409).json({ success: false, error: "Username already taken" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: { username, passwordHash },
    select: { id: true, username: true, createdAt: true },
  });

  const token = signToken({ userId: user.id, username: user.username });
  res.status(201).json({ success: true, data: { user, token } });
}

export async function login(
  req: Request,
  res: Response<ApiResponse>
): Promise<void> {
  const { username, password } = req.body as {
    username: string;
    password: string;
  };

  if (!username || !password) {
    res
      .status(400)
      .json({ success: false, error: "Username and password required" });
    return;
  }

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) {
    res.status(401).json({ success: false, error: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ success: false, error: "Invalid credentials" });
    return;
  }

  const token = signToken({ userId: user.id, username: user.username });
  res.json({
    success: true,
    data: {
      user: { id: user.id, username: user.username, createdAt: user.createdAt },
      token,
    },
  });
}
