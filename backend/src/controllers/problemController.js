import Problem from "../models/Problem.js";
import Submission from "../models/Submission.js";
import User from "../models/User.js";
import { executeWithWrapper, RunnerUnavailable } from "../lib/codeExecutor.js";
import { askCoach, coachEnabled } from "../lib/coach.js";
import { recordSolved } from "../lib/acadenceSso.js";
import { logError } from "../lib/logError.js";

const MAX_PAGE_SIZE = 100;

const MAX_CODE_LENGTH = 50000;

const checkCode = (code, language) => {
  if (typeof code !== "string" || !code || typeof language !== "string" || !language) return "Code and language are required";
  if (code.length > MAX_CODE_LENGTH) return "That code is too long";
  return null;
};

const sendRunError = (res, error, action) => {
  if (error instanceof RunnerUnavailable) {
    console.error("Code runner unavailable:", error.message);
    return res.status(503).json({
      success: false,
      message: "The code runner isn't answering right now. Your code is fine, please try again in a minute.",
    });
  }
  logError(`Error in ${action} code:`, error);
  return res.status(500).json({ success: false, message: `Failed to ${action} code` });
};

/**
 * GET /api/problems/stats
 * Get statistics about problems (difficulty counts) - FAST, no pagination
 */
export const getProblemsStats = async (req, res) => {
  try {
    // Use aggregation for fast count queries
    const stats = await Problem.aggregate([
      {
        $group: {
          _id: "$difficulty",
          count: { $sum: 1 },
        },
      },
    ]);

    const total = await Problem.countDocuments();

    const statsMap = {
      total,
      easy: 0,
      medium: 0,
      hard: 0,
    };

    stats.forEach((stat) => {
      const difficulty = stat._id.toLowerCase();
      if (difficulty in statsMap) {
        statsMap[difficulty] = stat.count;
      }
    });

    res.json({
      success: true,
      stats: statsMap,
    });
  } catch (error) {
    logError("Error in getProblemsStats:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch problem statistics",
    });
  }
};

/**
 * GET /api/problems
 * Get list of all problems (metadata only) - with pagination
 */
export const getProblems = async (req, res) => {
  try {
    const { difficulty, tags, title } = req.query;
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(MAX_PAGE_SIZE, Math.max(1, parseInt(req.query.limit) || 20));

    const filter = {};

    if (typeof title === "string" && title) {
      filter.title = title;
    }

    if (typeof difficulty === "string" && difficulty) {
      filter.difficulty = difficulty;
    }

    if (typeof tags === "string" && tags) {
      filter.tags = { $in: tags.split(",") };
    }

    const skip = (page - 1) * limit;

    const problems = await Problem.find(filter)
      .select("slug title difficulty tags acceptanceRate totalSubmissions")
      .sort({ sheetOrder: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Problem.countDocuments(filter);

    res.json({
      success: true,
      problems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    logError("Error in getProblems:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch problems",
    });
  }
};

/**
 * GET /api/problems/:slug
 * Get full problem details by slug
 */
export const getProblemBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    const problem = await Problem.findOne({ slug });

    if (!problem) {
      return res.status(404).json({
        success: false,
        message: "Problem not found",
      });
    }

    // Don't send hidden test cases to frontend
    const problemData = problem.toObject();
    problemData.testCount = problemData.testCases.length;
    problemData.testCases = problemData.testCases
      .filter((tc) => !tc.hidden)
      .map((tc) => ({
        input: tc.input,
        expectedOutput: tc.expectedOutput,
      }));

    res.json({
      success: true,
      problem: problemData,
    });
  } catch (error) {
    logError("Error in getProblemBySlug:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch problem",
    });
  }
};

/**
 * POST /api/problems/:slug/run
 * Run code against visible test cases only (REAL ONLINE JUDGE)
 */
export const runCode = async (req, res) => {
  try {
    const { slug } = req.params;
    const { code, language } = req.body;

    const invalid = checkCode(code, language);
    if (invalid) return res.status(400).json({ success: false, message: invalid });

    const problem = await Problem.findOne({ slug });

    if (!problem) {
      return res.status(404).json({
        success: false,
        message: "Problem not found",
      });
    }

    // Validate function signature exists
    if (!problem.functionSignature) {
      return res.status(500).json({
        success: false,
        message: "Problem configuration error: missing function signature",
      });
    }

    // Only run visible test cases
    const visibleTestCases = problem.testCases.filter((tc) => !tc.hidden);

    if (visibleTestCases.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No test cases available",
      });
    }

    // Execute with wrapper (user writes ONLY the function)
    const result = await executeWithWrapper(
      language,
      code,
      problem.functionSignature,
      visibleTestCases,
      problem.anyOrder
    );

    res.json({
      success: true,
      status: result.status,
      passedCount: result.passedCount,
      totalCount: result.totalCount,
      failedTestIndex: result.failedTestIndex,
      expectedOutput: result.expectedOutput,
      actualOutput: result.actualOutput,
      errorMessage: result.errorMessage,
      testCaseResults: result.testCaseResults || [],
    });
  } catch (error) {
    sendRunError(res, error, "run");
  }
};

/**
 * POST /api/problems/:slug/submit
 * Submit code and run against ALL test cases (including hidden) - REAL ONLINE JUDGE
 */
export const submitCode = async (req, res) => {
  try {
    const { slug } = req.params;
    const { code, language } = req.body;
    const userId = req.user?._id; // From auth middleware

    const invalid = checkCode(code, language);
    if (invalid) return res.status(400).json({ success: false, message: invalid });

    const problem = await Problem.findOne({ slug });

    if (!problem) {
      return res.status(404).json({
        success: false,
        message: "Problem not found",
      });
    }

    // Validate function signature exists
    if (!problem.functionSignature) {
      return res.status(500).json({
        success: false,
        message: "Problem configuration error: missing function signature",
      });
    }

    // Run ALL test cases (including hidden) - REAL ONLINE JUDGE
    const result = await executeWithWrapper(
      language,
      code,
      problem.functionSignature,
      problem.testCases,
      problem.anyOrder
    );

    // Update problem stats in one step, so submissions at the same moment all count
    const accepted = result.status === "Accepted" ? 1 : 0;
    await Problem.updateOne({ _id: problem._id }, [
      {
        $set: {
          totalSubmissions: { $add: [{ $ifNull: ["$totalSubmissions", 0] }, 1] },
          totalAccepted: { $add: [{ $ifNull: ["$totalAccepted", 0] }, accepted] },
        },
      },
      { $set: { acceptanceRate: { $multiply: [{ $divide: ["$totalAccepted", "$totalSubmissions"] }, 100] } } },
    ]);

    // Points only count the first time someone solves a problem.
    let acadencePoints = 0;
    if (accepted && !(await Submission.exists({ userId, problemSlug: slug, status: "Accepted" }))) {
      const owner = await User.findById(userId).select("+acadenceToken").lean();
      acadencePoints = await recordSolved(owner?.acadenceToken, slug, req.headers["x-timezone-offset"]);
    }

    // Save submission if user is authenticated
    if (userId) {
      await Submission.create({
        userId,
        problemId: problem._id,
        problemSlug: slug,
        code,
        language,
        status: result.status,
        runtime: 0, // Not tracked in new model
        testCasesPassed: result.passedCount,
        totalTestCases: result.totalCount,
        errorMessage: result.errorMessage,
      });
    }

    res.json({
      success: true,
      acadencePoints,
      status: result.status,
      passedCount: result.passedCount,
      totalCount: result.totalCount,
      failedTestIndex: result.failedTestIndex,
      expectedOutput: result.expectedOutput,
      actualOutput: result.actualOutput,
      errorMessage: result.errorMessage,
      // Hidden tests stay hidden, apart from the one that failed.
      testCaseResults: result.testCaseResults.filter((_, i) => !problem.testCases[i].hidden),
    });
  } catch (error) {
    sendRunError(res, error, "submit");
  }
};

/**
 * GET /api/problems/:slug/submissions
 * Get user's submissions for a specific problem
 */
export const getUserSubmissions = async (req, res) => {
  try {
    const { slug } = req.params;
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const submissions = await Submission.find({
      userId,
      problemSlug: slug,
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .select("-code"); // Don't send code in list

    res.json({
      success: true,
      submissions,
    });
  } catch (error) {
    logError("Error in getUserSubmissions:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch submissions",
    });
  }
};

/**
 * GET /api/submissions/recent
 * Get user's recent accepted submissions
 */
export const getRecentSubmissions = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    // Get recent accepted submissions
    const submissions = await Submission.find({
      userId,
      status: "Accepted",
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("problemId", "title difficulty tags")
      .select("problemSlug language status createdAt runtime");

    res.json({
      success: true,
      submissions,
    });
  } catch (error) {
    logError("Error in getRecentSubmissions:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch submissions",
    });
  }
};

/**
 * POST /api/problems/:slug/coach
 * A hint while solving, or a review once the solution was accepted
 */
export const coachCode = async (req, res) => {
  try {
    const { code, language } = req.body;
    const kind = req.body.kind === "review" ? "review" : "hint";
    const invalid = checkCode(code, language);
    if (invalid) return res.status(400).json({ success: false, message: invalid });
    if (!coachEnabled()) return res.status(503).json({ success: false, message: "Hints aren't set up on this server yet" });

    const problem = await Problem.findOne({ slug: String(req.params.slug) }).select("title description").lean();
    if (!problem) return res.status(404).json({ success: false, message: "Problem not found" });
    res.json({ success: true, kind, text: await askCoach(kind, { problem, language, code }) });
  } catch (error) {
    console.error("Error in coachCode:", error.message);
    res.status(502).json({ success: false, message: "The coach isn't answering right now. Please try again in a minute." });
  }
};
