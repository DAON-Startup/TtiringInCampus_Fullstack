import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, chatSessionsTable, chatMessagesTable, noticesTable } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

router.get("/chat/sessions", async (_req, res): Promise<void> => {
  const sessions = await db.select().from(chatSessionsTable).orderBy(desc(chatSessionsTable.updatedAt));

  const sessionsWithCount = await Promise.all(
    sessions.map(async (s) => {
      const [{ count }] = await db
        .select({ count: sql<number>`cast(count(*) as int)` })
        .from(chatMessagesTable)
        .where(eq(chatMessagesTable.sessionId, s.id));
      return {
        id: s.id,
        title: s.title,
        messageCount: count,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
      };
    })
  );

  res.json(sessionsWithCount);
});

router.post("/chat/sessions", async (req, res): Promise<void> => {
  const { title } = req.body;
  if (!title) {
    res.status(400).json({ error: "title is required" });
    return;
  }

  const [session] = await db.insert(chatSessionsTable).values({ title }).returning();
  res.status(201).json({
    id: session.id,
    title: session.title,
    messageCount: 0,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  });
});

router.get("/chat/sessions/:sessionId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.sessionId) ? req.params.sessionId[0] : req.params.sessionId;
  const sessionId = parseInt(raw, 10);
  if (isNaN(sessionId)) {
    res.status(400).json({ error: "Invalid sessionId" });
    return;
  }

  const [session] = await db.select().from(chatSessionsTable).where(eq(chatSessionsTable.id, sessionId));
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const messages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, sessionId))
    .orderBy(chatMessagesTable.createdAt);

  res.json({
    id: session.id,
    title: session.title,
    messages: messages.map(m => ({
      id: m.id,
      sessionId: m.sessionId,
      role: m.role,
      content: m.content,
      relatedNoticeIds: m.relatedNoticeIds,
      createdAt: m.createdAt.toISOString(),
    })),
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  });
});

router.delete("/chat/sessions/:sessionId", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.sessionId) ? req.params.sessionId[0] : req.params.sessionId;
  const sessionId = parseInt(raw, 10);
  if (isNaN(sessionId)) {
    res.status(400).json({ error: "Invalid sessionId" });
    return;
  }
  await db.delete(chatSessionsTable).where(eq(chatSessionsTable.id, sessionId));
  res.sendStatus(204);
});

router.post("/chat/sessions/:sessionId/messages", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.sessionId) ? req.params.sessionId[0] : req.params.sessionId;
  const sessionId = parseInt(raw, 10);
  if (isNaN(sessionId)) {
    res.status(400).json({ error: "Invalid sessionId" });
    return;
  }

  const { content } = req.body;
  if (!content) {
    res.status(400).json({ error: "content is required" });
    return;
  }

  const [session] = await db.select().from(chatSessionsTable).where(eq(chatSessionsTable.id, sessionId));
  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  // Save user message
  await db.insert(chatMessagesTable).values({
    sessionId,
    role: "user",
    content,
    relatedNoticeIds: [],
  });

  // Get conversation history
  const history = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, sessionId))
    .orderBy(chatMessagesTable.createdAt);

  // Get recent notices for context
  const recentNotices = await db
    .select()
    .from(noticesTable)
    .orderBy(desc(noticesTable.postedAt))
    .limit(20);

  const noticeContext = recentNotices
    .map(n => `[ID:${n.id}] [${n.category}] ${n.title} (${n.postedAt.toLocaleDateString("ko-KR")}) - ${n.content.substring(0, 200)}`)
    .join("\n");

  const systemPrompt = `당신은 인천대학교 학생들을 위한 공지사항 AI 에이전트입니다. 학생들이 학교 공지사항을 쉽게 찾고 이해할 수 있도록 도와줍니다.

다음은 최근 공지사항 목록입니다:
${noticeContext}

당신의 역할:
1. 학생들이 원하는 공지사항을 빠르게 찾아주기
2. 공지사항을 분석하여 중요한 일정과 준비사항을 알려주기
3. 학생이 해야 할 일(To-do) 목록을 만들어주기
4. 관련 공지사항의 ID를 응답에 포함하기 (예: "공지 #ID를 참고하세요")

응답 형식:
- 관련 공지사항이 있으면 반드시 "[NOTICE:ID]" 형식으로 언급하세요 (예: "[NOTICE:3]")
- 한국어로 친절하고 명확하게 답변하세요
- To-do 목록 제안 시 항목별로 번호를 매겨 주세요`;

  const chatMessages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: systemPrompt },
    ...history.slice(-10).map(m => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
  ];

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 2048,
      messages: chatMessages,
    });

    const aiResponse = completion.choices[0]?.message?.content ?? "죄송합니다. 응답을 생성할 수 없습니다.";

    // Extract related notice IDs from response
    const noticeMatches = aiResponse.match(/\[NOTICE:(\d+)\]/g) ?? [];
    const relatedNoticeIds = [...new Set(noticeMatches.map(m => parseInt(m.replace("[NOTICE:", "").replace("]", ""), 10)))];

    // Save assistant message
    const [assistantMessage] = await db.insert(chatMessagesTable).values({
      sessionId,
      role: "assistant",
      content: aiResponse,
      relatedNoticeIds,
    }).returning();

    // Update session updated_at
    await db.update(chatSessionsTable).set({ updatedAt: new Date() }).where(eq(chatSessionsTable.id, sessionId));

    res.json({
      id: assistantMessage.id,
      sessionId: assistantMessage.sessionId,
      role: assistantMessage.role,
      content: assistantMessage.content,
      relatedNoticeIds: assistantMessage.relatedNoticeIds,
      createdAt: assistantMessage.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get AI response");
    res.status(500).json({ error: "AI service unavailable" });
  }
});

export default router;
