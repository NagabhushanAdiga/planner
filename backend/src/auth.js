import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { User } from "./models.js";

const COOKIE = "planner_session";
const cookieOptions = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" };
const profile = (user) => ({ email: user.email, name: user.name, year: user.year });

const startSession = (res, user) => {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "30d" });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: 30 * 864e5 });
};

export const requireUser = async (req, res, next) => {
  let id;
  try { id = jwt.verify(req.cookies[COOKIE], process.env.JWT_SECRET).sub; } catch {}
  const user = id && await User.findById(id);
  if (!user) return res.status(401).json({ error: "Please log in." });
  req.user = user;
  next();
};

const credentials = (body) => ({
  email: String(body?.email ?? "").trim().toLowerCase(),
  password: String(body?.password ?? ""),
});

export const authRoutes = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Try again in 15 minutes." },
});

authRoutes.post("/register", limiter, async (req, res) => {
  const { email, password } = credentials(req.body);
  if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: "Enter a valid email." });
  if (password.length < 8) return res.status(400).json({ error: "Use at least 8 characters for the password." });
  // bcrypt ignores everything after 72 bytes.
  if (Buffer.byteLength(password) > 72) return res.status(400).json({ error: "Use a shorter password." });
  try {
    const user = await User.create({ email, passwordHash: await bcrypt.hash(password, 10) });
    startSession(res, user);
    res.status(201).json(profile(user));
  } catch (error) {
    if (error.code !== 11000) throw error;
    res.status(409).json({ error: "That email already has an account. Log in instead." });
  }
});

authRoutes.post("/login", limiter, async (req, res) => {
  const { email, password } = credentials(req.body);
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "Email or password is incorrect." });
  }
  startSession(res, user);
  res.json(profile(user));
});

authRoutes.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE, cookieOptions);
  res.json({ ok: true });
});

authRoutes.get("/me", requireUser, (req, res) => res.json(profile(req.user)));

authRoutes.put("/me", requireUser, async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  const year = Number(req.body?.year);
  if (!name || name.length > 30) return res.status(400).json({ error: "Enter a name of up to 30 characters." });
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return res.status(400).json({ error: "Enter a valid year." });
  req.user.set({ name, year });
  await req.user.save();
  res.json(profile(req.user));
});
