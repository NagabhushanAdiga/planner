import { app, connectDb } from "../src/app.js";

export default async function handler(req, res) {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    return res.status(500).json({ error: "Server environment variables are not configured." });
  }
  try {
    await connectDb();
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return res.status(503).json({ error: "Can't reach the database right now. Try again in a moment." });
  }
  return app(req, res);
}
