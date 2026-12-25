import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  name: { type: String, default: "" },
  year: { type: Number, default: 0 },
}, { timestamps: true });

const plannerSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  year: { type: Number, required: true },
  tasks: { type: [mongoose.Schema.Types.Mixed], default: [] },
  trips: { type: [mongoose.Schema.Types.Mixed], default: [] },
  leaves: { type: [mongoose.Schema.Types.Mixed], default: [] },
}, { timestamps: true });
plannerSchema.index({ user: 1, year: 1 }, { unique: true });

export const User = mongoose.model("User", userSchema);
export const Planner = mongoose.model("Planner", plannerSchema);
