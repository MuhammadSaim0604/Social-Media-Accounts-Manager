import path from "path";
import os from "os";
import fsp from "fs/promises";
import multer, { StorageEngine } from "multer";
import { v4 as uuidv4 } from "uuid";

export const SAM_DIR = path.join(os.homedir(), "SAM");
export const SAM_SHOTS_DIR = path.join(SAM_DIR, "shots");
export const SAM_MERGED_DIR = path.join(SAM_DIR, "merged");
export const SAM_TMP_DIR = path.join(SAM_DIR, "tmp");

export async function ensureSamDirs(): Promise<void> {
  await fsp.mkdir(SAM_SHOTS_DIR, { recursive: true });
  await fsp.mkdir(SAM_MERGED_DIR, { recursive: true });
  await fsp.mkdir(SAM_TMP_DIR, { recursive: true });
}

function videoFilter(
  _req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
): void {
  if (file.mimetype.startsWith("video/") || file.originalname.match(/\.(mp4|mov|avi|mkv|webm|m4v)$/i)) {
    cb(null, true);
  } else {
    cb(new Error("Only video files are allowed"));
  }
}

const shotsStorage: StorageEngine = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, SAM_SHOTS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".mp4";
    cb(null, `shot_${uuidv4()}${ext}`);
  },
});

const mergedStorage: StorageEngine = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, SAM_MERGED_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".mp4";
    cb(null, `merged_${uuidv4()}${ext}`);
  },
});

export const shotUploadMiddleware = multer({
  storage: shotsStorage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: videoFilter,
}).single("video");

export const mergedUploadMiddleware = multer({
  storage: mergedStorage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024 },
  fileFilter: videoFilter,
}).single("video");
