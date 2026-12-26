import { Router } from "express";
import { requirePermission } from "../middlewares/auth.ts";
import { listMessages } from "../services/messages.ts";

const router = Router();

// GET /v1/messages → os e-mails da agência para quem pede
router.get("/", ...requirePermission("messages:own"), async (_req, res) => {
  const { user, workspaceId } = res.locals;
  res.json({ data: await listMessages(workspaceId, user.id) });
});

export default router;
