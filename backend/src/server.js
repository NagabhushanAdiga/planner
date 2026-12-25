import "dotenv/config";
import cookieParser from "cookie-parser";
import express from "express";
import mongoose from "mongoose";
import { authRoutes } from "./auth.js";
import { Planner, User } from "./models.js";
import { plannerRoutes } from "./planner.js";

const { MONGODB_URI, JWT_SECRET, PORT = 4000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error("Set MONGODB_URI and JWT_SECRET in backend/.env (see .env.example).");
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 }));
app.use("/api/auth", authRoutes);
app.use("/api/planner", plannerRoutes);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

app.use((error, _req, res, _next) => {
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).json({ error: status === 500 ? "Something went wrong. Try again." : "The request was not valid." });
});

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  await Promise.all([User.init(), Planner.init()]);
} catch (error) {
  console.error("Could not connect to MongoDB. Check MONGODB_URI in backend/.env.\n" + error.message);
  process.exit(1);
}
app.listen(PORT, () => console.log("Planner API on http://localhost:" + PORT));
