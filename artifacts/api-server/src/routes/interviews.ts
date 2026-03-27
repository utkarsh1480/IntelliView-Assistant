import { Router, type IRouter } from "express";
import { db, interviewsTable, interviewMessagesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middleware/auth.js";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

function buildSystemPrompt(topic: string, difficulty: string): string {
  return `You are an expert technical interviewer conducting a ${difficulty} difficulty interview on the topic of "${topic}". 

Your role:
- Ask one focused technical question at a time
- Start with a relevant warm-up question about ${topic}
- Evaluate answers and provide brief feedback before asking the next question
- Adapt difficulty based on candidate responses
- After 4-6 questions, ask a coding problem related to ${topic}
- Be professional, encouraging, and constructive

Keep responses concise and focused. Ask follow-up questions when answers need clarification.
When presenting a coding problem, clearly describe the problem statement, input/output format, and example cases.`;
}

router.get("/interviews", requireAuth, async (req: AuthRequest, res) => {
  const interviews = await db
    .select()
    .from(interviewsTable)
    .where(eq(interviewsTable.userId, req.userId!))
    .orderBy(interviewsTable.createdAt);

  res.json(interviews.reverse());
});

router.post("/interviews", requireAuth, async (req: AuthRequest, res) => {
  const { topic, difficulty } = req.body;

  if (!topic || !difficulty) {
    res.status(400).json({ error: "Topic and difficulty are required" });
    return;
  }

  const [interview] = await db
    .insert(interviewsTable)
    .values({ userId: req.userId!, topic, difficulty, status: "active" })
    .returning();

  const systemPrompt = buildSystemPrompt(topic, difficulty);
  await db.insert(interviewMessagesTable).values({
    interviewId: interview.id,
    role: "system",
    content: systemPrompt,
  });

  res.status(201).json(interview);
});

router.get("/interviews/:id", requireAuth, async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid interview ID" });
    return;
  }

  const [interview] = await db
    .select()
    .from(interviewsTable)
    .where(and(eq(interviewsTable.id, id), eq(interviewsTable.userId, req.userId!)))
    .limit(1);

  if (!interview) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }

  const messages = await db
    .select()
    .from(interviewMessagesTable)
    .where(eq(interviewMessagesTable.interviewId, id))
    .orderBy(interviewMessagesTable.createdAt);

  res.json({ ...interview, messages });
});

router.post("/interviews/:id/messages", requireAuth, async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid interview ID" });
    return;
  }

  const { content } = req.body;
  if (!content) {
    res.status(400).json({ error: "Content is required" });
    return;
  }

  const [interview] = await db
    .select()
    .from(interviewsTable)
    .where(and(eq(interviewsTable.id, id), eq(interviewsTable.userId, req.userId!)))
    .limit(1);

  if (!interview) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }

  if (interview.status === "completed") {
    res.status(400).json({ error: "Interview is already completed" });
    return;
  }

  await db.insert(interviewMessagesTable).values({
    interviewId: id,
    role: "user",
    content,
  });

  const allMessages = await db
    .select()
    .from(interviewMessagesTable)
    .where(eq(interviewMessagesTable.interviewId, id))
    .orderBy(interviewMessagesTable.createdAt);

  const chatMessages = allMessages.map((m) => ({
    role: m.role as "system" | "user" | "assistant",
    content: m.content,
  }));

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  let fullResponse = "";

  const stream = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: chatMessages,
    stream: true,
  });

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) {
      fullResponse += text;
      res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
    }
  }

  await db.insert(interviewMessagesTable).values({
    interviewId: id,
    role: "assistant",
    content: fullResponse,
  });

  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  res.end();
});

router.post("/interviews/:id/complete", requireAuth, async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid interview ID" });
    return;
  }

  const [interview] = await db
    .select()
    .from(interviewsTable)
    .where(and(eq(interviewsTable.id, id), eq(interviewsTable.userId, req.userId!)))
    .limit(1);

  if (!interview) {
    res.status(404).json({ error: "Interview not found" });
    return;
  }

  const allMessages = await db
    .select()
    .from(interviewMessagesTable)
    .where(eq(interviewMessagesTable.interviewId, id))
    .orderBy(interviewMessagesTable.createdAt);

  const conversationText = allMessages
    .filter((m) => m.role !== "system")
    .map((m) => `${m.role === "user" ? "Candidate" : "Interviewer"}: ${m.content}`)
    .join("\n\n");

  const evalPrompt = `You are evaluating a technical interview on "${interview.topic}" (${interview.difficulty} difficulty).

Here is the full interview transcript:
${conversationText}

Provide a JSON evaluation with this exact structure:
{
  "score": <number 0-100>,
  "strengths": [<array of 2-4 string strengths>],
  "weaknesses": [<array of 2-4 string areas for improvement>],
  "feedback": "<2-3 sentence overall feedback>",
  "recommendation": "<one of: 'Strong Hire', 'Hire', 'No Hire', 'Strong No Hire'>"
}

Respond ONLY with the JSON object, no other text.`;

  const evalResponse = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [{ role: "user", content: evalPrompt }],
  });

  let report = {
    score: 70,
    strengths: ["Showed enthusiasm", "Attempted the problems"],
    weaknesses: ["Needs more practice", "Communication could be clearer"],
    feedback: "The candidate showed good potential but needs more preparation.",
    recommendation: "No Hire",
  };

  try {
    const raw = evalResponse.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(raw);
    report = { ...report, ...parsed };
  } catch {
    // use defaults
  }

  await db
    .update(interviewsTable)
    .set({
      status: "completed",
      score: report.score,
      strengths: JSON.stringify(report.strengths),
      weaknesses: JSON.stringify(report.weaknesses),
      feedback: report.feedback,
      recommendation: report.recommendation,
      completedAt: new Date(),
    })
    .where(eq(interviewsTable.id, id));

  res.json({ interviewId: id, ...report });
});

export default router;
