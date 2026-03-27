import { Router, type IRouter } from "express";
import { db, interviewsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../middleware/auth.js";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

const JUDGE0_BASE_URL = "https://judge0-ce.p.rapidapi.com";
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || "";

interface Judge0Result {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  status: { id: number; description: string };
  time: string | null;
  memory: number | null;
}

async function executeCode(code: string, languageId: number, stdin: string = ""): Promise<Judge0Result | null> {
  if (!RAPIDAPI_KEY) {
    return null;
  }

  try {
    const submitRes = await fetch(`${JUDGE0_BASE_URL}/submissions?base64_encoded=false&wait=true`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-RapidAPI-Key": RAPIDAPI_KEY,
        "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
      },
      body: JSON.stringify({
        source_code: code,
        language_id: languageId,
        stdin,
      }),
    });

    if (!submitRes.ok) return null;
    return submitRes.json() as Promise<Judge0Result>;
  } catch {
    return null;
  }
}

router.post("/interviews/:id/code", requireAuth, async (req: AuthRequest, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid interview ID" });
    return;
  }

  const { code, language, languageId, stdin = "", problem } = req.body;

  if (!code || !language || !languageId || !problem) {
    res.status(400).json({ error: "code, language, languageId, and problem are required" });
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

  const executionResult = await executeCode(code, languageId, stdin);

  const evalPrompt = `You are evaluating code submitted during a technical interview.

Problem: ${problem}

Candidate's ${language} code:
\`\`\`${language}
${code}
\`\`\`

${executionResult
  ? `Execution result:
Status: ${executionResult.status.description}
Output: ${executionResult.stdout || "(no output)"}
Error: ${executionResult.stderr || executionResult.compile_output || "(no errors)"}`
  : "Code execution was not available, evaluate based on the code logic only."}

Evaluate the solution and respond with ONLY this JSON:
{
  "correct": <boolean - whether the solution correctly solves the problem>,
  "timeComplexity": "<e.g. O(n), O(n log n), O(n²)>",
  "spaceComplexity": "<e.g. O(1), O(n)>",
  "feedback": "<2-3 sentences of specific, constructive feedback>",
  "score": <number 0-100>
}`;

  const evalResponse = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [{ role: "user", content: evalPrompt }],
  });

  let aiEvaluation = {
    correct: false,
    timeComplexity: "Unknown",
    spaceComplexity: "Unknown",
    feedback: "Unable to evaluate at this time.",
    score: 0,
  };

  try {
    const raw = evalResponse.choices[0]?.message?.content || "{}";
    const parsed = JSON.parse(raw);
    aiEvaluation = { ...aiEvaluation, ...parsed };
  } catch {
    // use defaults
  }

  res.json({
    stdout: executionResult?.stdout ?? null,
    stderr: executionResult?.stderr ?? null,
    compileOutput: executionResult?.compile_output ?? null,
    status: executionResult?.status.description ?? "Not executed",
    executionTime: executionResult?.time ?? null,
    memoryUsed: executionResult?.memory ? `${executionResult.memory} KB` : null,
    aiEvaluation,
  });
});

export default router;
