import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { exec } from "child_process";
import axios from "axios";
import { prisma } from "../lib/prisma";

const UPLOADS_DIR = path.join(__dirname, "../../uploads");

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

function runFfmpeg(cmd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    exec(cmd, (err, _stdout, stderr) => {
      if (err) {
        console.error("[Merge] FFmpeg stderr:", stderr);
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

export async function mergeVideos(
  projectId: string,
  videoUrls: string[]
): Promise<void> {
  await fsp.mkdir(UPLOADS_DIR, { recursive: true });

  const workDir = path.join(UPLOADS_DIR, `tmp_${projectId}_${Date.now()}`);
  await fsp.mkdir(workDir, { recursive: true });

  const fileListPath = path.join(workDir, "filelist.txt");
  const outputFilename = `merged_${projectId}.mp4`;
  const outputPath = path.join(UPLOADS_DIR, outputFilename);

  try {
    console.log(
      `[Merge] Downloading ${videoUrls.length} videos for project ${projectId}...`
    );

    let fileList = "";

    for (let i = 0; i < videoUrls.length; i++) {
      const filePath = path.join(workDir, `shot_${i}.mp4`);
      await downloadVideo(videoUrls[i], filePath);
      fileList += `file '${filePath}'\n`;
      console.log(`[Merge] Downloaded shot ${i + 1}/${videoUrls.length}`);
    }

    await fsp.writeFile(fileListPath, fileList);

    console.log(`[Merge] Merging videos for project ${projectId}...`);

    const cmd = `ffmpeg -y -f concat -safe 0 -i "${fileListPath}" -c copy "${outputPath}"`;
    await runFfmpeg(cmd);

    console.log(`[Merge] Merge complete for project ${projectId}`);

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

    await prisma.project.update({
      where: { id: projectId },
      data: { status: "SHOTS_ARRANGED" },
    });

    throw err;
  } finally {
    await fsp.rm(workDir, { recursive: true, force: true }).catch(() => null);
  }
}
