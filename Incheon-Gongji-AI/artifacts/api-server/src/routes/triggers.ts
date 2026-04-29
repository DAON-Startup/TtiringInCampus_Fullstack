import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, triggersTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/triggers", async (_req, res): Promise<void> => {
  const triggers = await db.select().from(triggersTable).orderBy(triggersTable.createdAt);
  res.json(triggers.map(t => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
  })));
});

router.post("/triggers", async (req, res): Promise<void> => {
  const { keyword, category } = req.body;
  if (!keyword) {
    res.status(400).json({ error: "keyword is required" });
    return;
  }
  const [trigger] = await db
    .insert(triggersTable)
    .values({ keyword, category: category ?? null })
    .returning();
  res.status(201).json({
    ...trigger,
    createdAt: trigger.createdAt.toISOString(),
  });
});

router.patch("/triggers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { keyword, category, isActive } = req.body;
  const updates: Partial<typeof triggersTable.$inferInsert> = {};
  if (keyword !== undefined) updates.keyword = keyword;
  if (category !== undefined) updates.category = category;
  if (isActive !== undefined) updates.isActive = isActive;

  const [trigger] = await db.update(triggersTable).set(updates).where(eq(triggersTable.id, id)).returning();
  if (!trigger) {
    res.status(404).json({ error: "Trigger not found" });
    return;
  }
  res.json({
    ...trigger,
    createdAt: trigger.createdAt.toISOString(),
  });
});

router.delete("/triggers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(triggersTable).where(eq(triggersTable.id, id));
  res.sendStatus(204);
});

export default router;
