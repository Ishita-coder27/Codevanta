import express from "express";
import {
  getProblems,
  getProblemsStats,
  getProblemBySlug,
  runCode,
  submitCode,
  getUserSubmissions,
  getRecentSubmissions,
} from "../controllers/problemController.js";
import { protectRoute } from "../middleware/protectRoute.js";
import { runLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

// Public routes
router.get("/stats", getProblemsStats); // Must be before /:slug to avoid conflict
router.get("/", getProblems);
router.get("/:slug", getProblemBySlug);

// Protected routes
router.post("/:slug/run", protectRoute, runLimiter, runCode);
router.post("/:slug/submit", protectRoute, runLimiter, submitCode);
router.get("/:slug/submissions", protectRoute, getUserSubmissions);

export default router;
