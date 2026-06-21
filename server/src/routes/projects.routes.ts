import { Router } from "express";
import {
  getProjects,
  getPendingProjects,
  getProject,
  reorderShots,
  deleteProject,
} from "../controllers/projects.controller";
import { authMiddleware } from "../middleware/auth";

const router = Router();

router.use(authMiddleware);

router.get("/", getProjects);
router.get("/pending", getPendingProjects);
router.get("/:id", getProject);
router.delete("/:id", deleteProject);
router.put("/:projectId/shots/reorder", reorderShots);

export default router;
