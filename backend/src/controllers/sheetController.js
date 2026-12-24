import Problem from "../models/Problem.js";
import Submission from "../models/Submission.js";
import User from "../models/User.js";

/** GET /api/sheet: every topic with its problems, and what this learner has done. */
export async function getSheet(req, res) {
  try {
    const userId = req.user._id;
    const [problems, solved, tried] = await Promise.all([
      Problem.find({ topic: { $exists: true } }).select("slug title difficulty topic").sort({ sheetOrder: 1 }).lean(),
      Submission.distinct("problemSlug", { userId, status: "Accepted" }),
      Submission.distinct("problemSlug", { userId }),
    ]);
    const isSolved = new Set(solved);
    const isTried = new Set(tried);
    const isStarred = new Set(req.user.starredProblems);

    const topics = new Map();
    for (const { slug, title, difficulty, topic } of problems) {
      if (!topics.has(topic)) topics.set(topic, []);
      topics.get(topic).push({
        slug, title, difficulty,
        solved: isSolved.has(slug),
        tried: isTried.has(slug),
        starred: isStarred.has(slug),
      });
    }
    res.json({ topics: [...topics].map(([name, items]) => ({ name, problems: items })) });
  } catch (error) {
    console.error("Error in getSheet:", error.message);
    res.status(500).json({ message: "Couldn't load the sheet. Please try again." });
  }
}

/** PUT /api/sheet/star: marks a problem to come back to. */
export async function starProblem(req, res) {
  try {
    const { slug, starred } = req.body;
    if (typeof slug !== "string" || !(await Problem.exists({ slug }))) {
      return res.status(404).json({ message: "Problem not found" });
    }
    await User.updateOne({ _id: req.user._id }, { [starred ? "$addToSet" : "$pull"]: { starredProblems: slug } });
    res.json({ slug, starred: Boolean(starred) });
  } catch (error) {
    console.error("Error in starProblem:", error.message);
    res.status(500).json({ message: "Couldn't save that. Please try again." });
  }
}
