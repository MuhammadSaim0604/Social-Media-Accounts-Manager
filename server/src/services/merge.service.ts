import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import axios from "axios";
import ffmpeg from "fluent-ffmpeg";
import { prisma } from "../lib/prisma";

const UPLOADS_DIR = path.join(__dirname, "../../uploads");

async function ensureUploadsDir(): Promise<void> {
  await fsp.mkdir(UPLOADS_DIR, { recursive: true });
}

async function downloadVideo(url: string, dest: string): Promise<void> {
  const response = await axios({
    method: "GET",
    url,
    responseType: "stream",
    timeout: 60000,
  });

  const writer = fs.createWriteStream(dest);
  return new Promise((resolve, reject) => {
    response.data.pipe(writer);
    writer.on("finish", resolve);
    writer.on("error", reject);
  });
}

export async function mergeVideos(
  projectId: string,
  videoUrls: string[]
): Promise<void> {
  await ensureUploadsDir();

  const workDir = path.join(UPLOADS_DIR, `tmp_${projectId}_${Date.now()}`);
  await fsp.mkdir(workDir, { recursive: true });

  const outputFilename = `merged_${projectId}.mp4`;
  const outputPath = path.join(UPLOADS_DIR, outputFilename);

  try {
    console.log(`[Merge] Downloading ${videoUrls.length} videos for project ${projectId}...`);

    const localPaths: string[] = [];

    for (let i = 0; i < videoUrls.length; i++) {
      const localPath = path.join(workDir, `shot_${i}.mp4`);
      await downloadVideo(videoUrls[i], localPath);
      localPaths.push(localPath);
      console.log(`[Merge] Downloaded shot ${i + 1}/${videoUrls.length}`);
    }

    console.log(`[Merge] Merging videos for project ${projectId}...`);

    await new Promise<void>((resolve, reject) => {
      const command = ffmpeg();

      localPaths.forEach((p) => command.input(p));

      command
        .on("error", (err) => {
          console.error(`[Merge] FFmpeg error for project ${projectId}:`, err);
          reject(err);
        })
        .on("end", () => {
          console.log(`[Merge] Merge complete for project ${projectId}`);
          resolve();
        })
        .mergeToFile(outputPath, workDir);
    });

    const baseUrl = process.env.BASE_URL || "http://localhost:3000";
    const mergedVideoUrl = `${baseUrl}/uploads/${outputFilename}`;

    await prisma.project.update({
      where: { id: projectId },
      data: {
        status: "MERGED",
        mergedVideoPath: outputPath,
        mergedVideoUrl,
      },
    });

    console.log(`[Merge] Project ${projectId} status set to MERGED`);
  } catch (err) {
    console.error(`[Merge] Failed for project ${projectId}:`, err);
    throw err;
  } finally {
    await fsp.rm(workDir, { recursive: true, force: true }).catch(() => null);
  }
}
