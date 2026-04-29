import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, bookmarksTable, noticesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/bookmarks", async (_req, res): Promise<void> => {
  const bookmarks = await db
    .select({
      id: bookmarksTable.id,
      noticeId: bookmarksTable.noticeId,
      createdAt: bookmarksTable.createdAt,
      notice: {
        id: noticesTable.id,
        title: noticesTable.title,
        content: noticesTable.content,
        category: noticesTable.category,
        author: noticesTable.author,
        viewCount: noticesTable.viewCount,
        isImportant: noticesTable.isImportant,
        attachmentCount: noticesTable.attachmentCount,
        postedAt: noticesTable.postedAt,
        createdAt: noticesTable.createdAt,
      },
    })
    .from(bookmarksTable)
    .innerJoin(noticesTable, eq(bookmarksTable.noticeId, noticesTable.id))
    .orderBy(bookmarksTable.createdAt);

  res.json(bookmarks.map(b => ({
    ...b,
    createdAt: b.createdAt.toISOString(),
    notice: {
      ...b.notice,
      postedAt: b.notice.postedAt.toISOString(),
      createdAt: b.notice.createdAt.toISOString(),
    },
  })));
});

router.post("/bookmarks", async (req, res): Promise<void> => {
  const { noticeId } = req.body;
  if (!noticeId) {
    res.status(400).json({ error: "noticeId is required" });
    return;
  }

  const existing = await db.select().from(bookmarksTable).where(eq(bookmarksTable.noticeId, noticeId));
  if (existing.length > 0) {
    const notice = await db.select().from(noticesTable).where(eq(noticesTable.id, noticeId));
    if (!notice[0]) {
      res.status(404).json({ error: "Notice not found" });
      return;
    }
    res.status(201).json({
      ...existing[0],
      createdAt: existing[0].createdAt.toISOString(),
      notice: {
        ...notice[0],
        postedAt: notice[0].postedAt.toISOString(),
        createdAt: notice[0].createdAt.toISOString(),
      },
    });
    return;
  }

  const [bookmark] = await db
    .insert(bookmarksTable)
    .values({ noticeId })
    .returning();

  const [notice] = await db.select().from(noticesTable).where(eq(noticesTable.id, noticeId));
  if (!notice) {
    res.status(404).json({ error: "Notice not found" });
    return;
  }

  res.status(201).json({
    ...bookmark,
    createdAt: bookmark.createdAt.toISOString(),
    notice: {
      ...notice,
      postedAt: notice.postedAt.toISOString(),
      createdAt: notice.createdAt.toISOString(),
    },
  });
});

router.delete("/bookmarks/:noticeId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.noticeId) ? req.params.noticeId[0] : req.params.noticeId;
  const noticeId = parseInt(raw, 10);
  if (isNaN(noticeId)) {
    res.status(400).json({ error: "Invalid noticeId" });
    return;
  }
  await db.delete(bookmarksTable).where(eq(bookmarksTable.noticeId, noticeId));
  res.sendStatus(204);
});

export default router;
