import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import { PrismaClient } from "@prisma/client";

import authRoutes from "./routes/auth.routes";
import accountRoutes from "./routes/accounts.routes";
import platformRoutes from "./routes/platforms.routes";
import projectRoutes from "./routes/projects.routes";
import videoRoutes from "./routes/videos.routes";
import webhookRoutes from "./routes/webhook.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import { errorHandler } from "./middleware/errorHandler";

export const prisma = new PrismaClient();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.use("/api/auth", authRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/accounts/:accountId/platforms", platformRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/webhook", webhookRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ success: true, message: "Server is running" });
});

app.use(errorHandler);

async function main() {
  await prisma.$connect();
  console.log("[DB] Connected to SQLite via Prisma");

  app.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("[Server] Failed to start:", err);
  process.exit(1);
});
