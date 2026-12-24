import express from "express";
import { acadenceLogin } from "../controllers/authController.js";
import { signInLimiter } from "../middleware/rateLimit.js";

const router = express.Router();

router.post("/acadence", signInLimiter, acadenceLogin);

export default router;
