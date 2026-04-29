import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { signToken } from "../lib/jwt.js";
import { requireAuth } from "../middleware/auth.js";

const router: IRouter = Router();

router.post("/auth/signup", async (req, res): Promise<void> => {
  const { email, password, name, department, studentId } = req.body;

  if (!email || !password || !name || !department || !studentId) {
    res.status(400).json({ error: "모든 필드를 입력해주세요." });
    return;
  }

  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing.length > 0) {
    res.status(409).json({ error: "이미 사용 중인 이메일입니다." });
    return;
  }

  const hashed = await bcrypt.hash(password, 10);
  const [user] = await db
    .insert(usersTable)
    .values({ email, password: hashed, name, department, studentId })
    .returning();

  const token = signToken({ userId: user.id, email: user.email, name: user.name }, false);
  res.status(201).json({
    token,
    user: { id: user.id, email: user.email, name: user.name, department: user.department, studentId: user.studentId },
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password, rememberMe } = req.body;

  if (!email || !password) {
    res.status(400).json({ error: "이메일과 비밀번호를 입력해주세요." });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user) {
    res.status(401).json({ error: "이메일 또는 비밀번호가 올바르지 않습니다." });
    return;
  }

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) {
    res.status(401).json({ error: "이메일 또는 비밀번호가 올바르지 않습니다." });
    return;
  }

  const token = signToken({ userId: user.id, email: user.email, name: user.name }, !!rememberMe);
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, department: user.department, studentId: user.studentId },
  });
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId));
  if (!user) {
    res.status(404).json({ error: "사용자를 찾을 수 없습니다." });
    return;
  }
  res.json({ id: user.id, email: user.email, name: user.name, department: user.department, studentId: user.studentId });
});

router.patch("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const { password, name, department, studentId } = req.body;

  const updates: Partial<typeof usersTable.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (name) updates.name = name;
  if (department) updates.department = department;
  if (studentId) updates.studentId = studentId;
  if (password) {
    if (password.length < 6) {
      res.status(400).json({ error: "비밀번호는 6자 이상이어야 합니다." });
      return;
    }
    updates.password = await bcrypt.hash(password, 10);
  }

  const [updated] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, req.user!.userId))
    .returning();

  res.json({ id: updated.id, email: updated.email, name: updated.name, department: updated.department, studentId: updated.studentId });
});

export default router;
