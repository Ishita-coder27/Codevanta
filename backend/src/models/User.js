import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    profileImage: {
      type: String,
      default: "",
    },
    clerkId: {
      type: String,
      required: true,
      unique: true,
    },
    // Problems on the interview sheet to come back to (by slug)
    starredProblems: [String],
    // Lets this server count solved problems towards the person's Acadence points
    acadenceToken: { type: String, select: false },
    preferences: {
      allowRemoteEditing: {
        type: Boolean,
        default: true, // By default, allow remote editing
      },
    },
  },
  { timestamps: true } // createdAt, updatedAt
);

const User = mongoose.model("User", userSchema);

export default User;