import { Router } from "express";
import { handleWebhook } from "../controllers/webhook.controller";

const router = Router();

router.post("/:webhookToken", handleWebhook);

export default router;
