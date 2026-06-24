import { Router } from "express";
import {
  getProjects,
  getPendingProjects,
  getProject,
  createProject,
  uploadShotToProject,
  deleteShot,
  reorderShots,
  deleteProject,
} from "../controllers/projects.controller";
import { authMiddleware } from "../middleware/auth";

const router = Router();

router.use(authMiddleware);

router.get("/", getProjects);
router.get("/pending", getPendingProjects);
router.get("/:id", getProject);
router.post("/", createProject);
router.delete("/:id", deleteProject);
router.put("/:projectId/shots/reorder", reorderShots);
router.post("/:projectId/shots/upload", uploadShotToProject);
router.delete("/:projectId/shots/:shotId", deleteShot);

export default router;
