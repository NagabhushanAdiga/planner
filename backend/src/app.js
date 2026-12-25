import cookieParser from "cookie-parser";
import express from "express";
import mongoose from "mongoose";
import { authRoutes } from "./auth.js";
import { Planner, User } from "./models.js";
import { plannerRoutes } from "./planner.js";

let dbPromise = null;

export function connectDb() {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!dbPromise) {
    dbPromise = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
      .then(() => Promise.all([User.init(), Planner.init()]))
      .catch((error) => {
        dbPromise = null;
        throw error;
      });
  }
  return dbPromise;
}

export const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

app.get(["/", "/api"], (_req, res) => res.json({ ok: true, service: "planner-api" }));
app.get("/api/health", (_req, res) => res.json({ ok: true, database: mongoose.connection.readyState === 1 }));
app.use("/api/auth", authRoutes);
app.use("/api/planner", plannerRoutes);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

app.use((error, _req, res, _next) => {
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).json({ error: status === 500 ? "Something went wrong. Try again." : "The request was not valid." });
});
