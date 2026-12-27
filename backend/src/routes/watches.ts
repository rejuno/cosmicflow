import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../lib/errors.ts";
import { requirePermission } from "../middlewares/auth.ts";
import type { Me } from "../schemas/account.ts";
import { listWatches, stopWatching, watchNight } from "../services/skyWatch.ts";

const router = Router();
router.use(...requirePermission("sky:watch"));

const who = (res: { locals: object }) => {
  const { user, workspaceId } = res.locals as { user: Me; workspaceId: string };
  return [workspaceId, user.id] as const;
};
// Um id impossível nem chega ao banco
function nightId(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Noite não encontrada");
  return id.data;
}

// GET /v1/watches → as noites que eu pedi para acompanhar
router.get("/", async (_req, res) => {
  res.json(await listWatches(...who(res)));
});

// PUT /v1/watches/:nightId → avise se o céu desta noite melhorar. Pedir de novo não muda nada
router.put("/:nightId", async (req, res) => {
  res.json(await watchNight(...who(res), nightId(req.params.nightId)));
});

// DELETE /v1/watches/:nightId → não avise mais
router.delete("/:nightId", async (req, res) => {
  res.json(await stopWatching(...who(res), nightId(req.params.nightId)));
});

export default router;
