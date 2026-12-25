import "dotenv/config";
import { app, connectDb } from "./app.js";

const { MONGODB_URI, JWT_SECRET, PORT = 4000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error("Set MONGODB_URI and JWT_SECRET in backend/.env (see .env.example).");
  process.exit(1);
}

try {
  await connectDb();
} catch (error) {
  console.error("Could not connect to MongoDB. Check MONGODB_URI in backend/.env.\n" + error.message);
  process.exit(1);
}
app.listen(PORT, () => console.log("Planner API on http://localhost:" + PORT));
