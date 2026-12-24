import express from "express";
import { protectRoute } from "../middleware/protectRoute.js";
import { getSheet, starProblem } from "../controllers/sheetController.js";

const router = express.Router();

router.get("/", protectRoute, getSheet);
router.put("/star", protectRoute, starProblem);

export default router;
