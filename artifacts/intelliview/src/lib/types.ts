export interface User {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Interview {
  id: number;
  userId: number;
  topic: string;
  difficulty: "easy" | "medium" | "hard";
  status: "active" | "completed";
  score?: number | null;
  createdAt: string;
  completedAt?: string | null;
}

export interface InterviewMessage {
  id: number;
  interviewId: number;
  role: "system" | "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface InterviewWithMessages extends Interview {
  messages: InterviewMessage[];
}

export interface InterviewReport {
  interviewId: number;
  score: number;
  strengths: string[];
  weaknesses: string[];
  feedback: string;
  recommendation: string;
}

export interface CodeResultAiEvaluation {
  correct: boolean;
  timeComplexity: string;
  spaceComplexity: string;
  feedback: string;
  score: number;
}

export interface CodeResult {
  stdout?: string | null;
  stderr?: string | null;
  compileOutput?: string | null;
  status: string;
  executionTime?: string | null;
  memoryUsed?: string | null;
  aiEvaluation: CodeResultAiEvaluation;
}
