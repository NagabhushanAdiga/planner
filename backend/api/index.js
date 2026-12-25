import { app, connectDb } from "../src/app.js";

export default async function handler(req, res) {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    return res.status(500).json({ error: "Server environment variables are not configured." });
  }
  await connectDb();
  return app(req, res);
}
