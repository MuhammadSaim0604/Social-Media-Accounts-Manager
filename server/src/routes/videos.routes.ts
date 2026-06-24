import { Router } from "express";
import {
  getMergedVideos,
  getMergedVideo,
  requestMerge,
  getMergeStatus,
  uploadMergedVideo,
  addUploadRecord,
  removeUploadRecord,
} from "../controllers/videos.controller";
import { authMiddleware } from "../middleware/auth";

const router = Router();

router.use(authMiddleware);

router.get("/", getMergedVideos);
router.get("/:projectId", getMergedVideo);
router.post("/:projectId/merge", requestMerge);
router.get("/:projectId/merge-status", getMergeStatus);
router.post("/:projectId/upload-merged", uploadMergedVideo);
router.post("/:projectId/upload-record", addUploadRecord);
router.delete("/:projectId/upload-record/:platformId", removeUploadRecord);

export default router;
