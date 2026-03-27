import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import interviewsRouter from "./interviews.js";
import codeRouter from "./code.js";
import openaiRouter from "./openai-routes.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(interviewsRouter);
router.use(codeRouter);
router.use(openaiRouter);

export default router;
