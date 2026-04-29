import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, todosTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/todos", async (_req, res): Promise<void> => {
  const todos = await db.select().from(todosTable).orderBy(todosTable.createdAt);
  res.json(todos.map(t => ({
    ...t,
    dueDate: t.dueDate ? t.dueDate.toISOString() : null,
    createdAt: t.createdAt.toISOString(),
  })));
});

router.post("/todos", async (req, res): Promise<void> => {
  const { title, description, dueDate, sourceNoticeId, priority = "medium" } = req.body;
  if (!title) {
    res.status(400).json({ error: "title is required" });
    return;
  }
  const [todo] = await db
    .insert(todosTable)
    .values({
      title,
      description: description ?? null,
      dueDate: dueDate ? new Date(dueDate) : null,
      sourceNoticeId: sourceNoticeId ?? null,
      priority,
    })
    .returning();
  res.status(201).json({
    ...todo,
    dueDate: todo.dueDate ? todo.dueDate.toISOString() : null,
    createdAt: todo.createdAt.toISOString(),
  });
});

router.patch("/todos/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const { title, description, completed, dueDate, priority } = req.body;
  const updates: Partial<typeof todosTable.$inferInsert> = {};
  if (title !== undefined) updates.title = title;
  if (description !== undefined) updates.description = description;
  if (completed !== undefined) updates.completed = completed;
  if (dueDate !== undefined) updates.dueDate = dueDate ? new Date(dueDate) : null;
  if (priority !== undefined) updates.priority = priority;

  const [todo] = await db.update(todosTable).set(updates).where(eq(todosTable.id, id)).returning();
  if (!todo) {
    res.status(404).json({ error: "Todo not found" });
    return;
  }
  res.json({
    ...todo,
    dueDate: todo.dueDate ? todo.dueDate.toISOString() : null,
    createdAt: todo.createdAt.toISOString(),
  });
});

router.delete("/todos/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(todosTable).where(eq(todosTable.id, id));
  res.sendStatus(204);
});

export default router;
