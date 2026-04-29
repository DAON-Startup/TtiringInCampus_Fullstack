import { Router, type IRouter } from "express";
import { eq, ilike, and, sql, desc } from "drizzle-orm";
import { db, noticesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/notices/stats", async (req, res): Promise<void> => {
  const categories = [
    { category: "학사일정", label: "학사일정" },
    { category: "장학", label: "장학" },
    { category: "취업/창업", label: "취업/창업" },
    { category: "행사/공모전", label: "행사/공모전" },
    { category: "일반", label: "일반" },
  ];

  const stats = await Promise.all(
    categories.map(async (c) => {
      const [result] = await db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(noticesTable)
        .where(eq(noticesTable.category, c.category));
      return { ...c, count: result?.count ?? 0 };
    })
  );

  const [totalResult] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(noticesTable);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const [recentResult] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(noticesTable)
    .where(sql`${noticesTable.postedAt} >= ${sevenDaysAgo}`);

  res.json({
    categories: stats,
    totalNotices: totalResult?.count ?? 0,
    recentCount: recentResult?.count ?? 0,
  });
});

router.get("/notices/recent", async (req, res): Promise<void> => {
  const notices = await db
    .select()
    .from(noticesTable)
    .orderBy(desc(noticesTable.postedAt))
    .limit(10);

  res.json(notices.map(n => ({
    ...n,
    postedAt: n.postedAt.toISOString(),
    createdAt: n.createdAt.toISOString(),
  })));
});

router.get("/notices", async (req, res): Promise<void> => {
  const { category, search, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = Math.min(parseInt(limit, 10) || 20, 100);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (category && category !== "전체") {
    conditions.push(eq(noticesTable.category, category));
  }
  if (search) {
    conditions.push(ilike(noticesTable.title, `%${search}%`));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ count }] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(noticesTable)
    .where(where);

  const notices = await db
    .select()
    .from(noticesTable)
    .where(where)
    .orderBy(desc(noticesTable.postedAt))
    .limit(limitNum)
    .offset(offset);

  res.json({
    notices: notices.map(n => ({
      ...n,
      postedAt: n.postedAt.toISOString(),
      createdAt: n.createdAt.toISOString(),
    })),
    total: count,
    page: pageNum,
    limit: limitNum,
  });
});

router.get("/notices/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid notice id" });
    return;
  }

  const [notice] = await db.select().from(noticesTable).where(eq(noticesTable.id, id));
  if (!notice) {
    res.status(404).json({ error: "Notice not found" });
    return;
  }

  await db
    .update(noticesTable)
    .set({ viewCount: notice.viewCount + 1 })
    .where(eq(noticesTable.id, id));

  res.json({
    ...notice,
    viewCount: notice.viewCount + 1,
    postedAt: notice.postedAt.toISOString(),
    createdAt: notice.createdAt.toISOString(),
  });
});

export default router;
