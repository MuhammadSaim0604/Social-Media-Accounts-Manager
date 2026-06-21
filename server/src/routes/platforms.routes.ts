import { Router } from "express";
import {
  getPlatforms,
  addPlatform,
  updatePlatform,
  deletePlatform,
} from "../controllers/platforms.controller";
import { authMiddleware } from "../middleware/auth";

const router = Router({ mergeParams: true });

router.use(authMiddleware);

router.get("/", getPlatforms);
router.post("/", addPlatform);
router.put("/:platformId", updatePlatform);
router.delete("/:platformId", deletePlatform);

export default router;
