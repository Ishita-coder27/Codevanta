// Adds the interview sheet's problems, or updates them if they already exist.
// Submissions, statistics and any other problems are left alone.
import mongoose from "mongoose";
import Problem from "../models/Problem.js";
import { buildProblems } from "../data/problems/index.js";
import { ENV } from "../lib/env.js";

try {
  await mongoose.connect(ENV.DB_URL);
  const problems = buildProblems();
  const { upsertedCount, matchedCount } = await Problem.bulkWrite(
    problems.map((problem) => ({ updateOne: { filter: { slug: problem.slug }, update: { $set: problem }, upsert: true } }))
  );
  console.log(`Interview sheet ready: ${upsertedCount} problems added, ${matchedCount} already there.`);
} catch (error) {
  console.error("Could not add the problems:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
