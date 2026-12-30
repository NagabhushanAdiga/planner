import { Router } from "express";
import { requireUser } from "./auth.js";
import { Planner } from "./models.js";

const CATEGORIES = ["study", "health", "money", "habits", "travel", "others"];
const SCOPES = ["week", "month", "year", "custom"];

// Returns only the fields the planner uses, or null if the task can't be shown.
const cleanTask = (t) => {
  if (!t || typeof t !== "object") return null;
  const title = String(t.title ?? "").trim().slice(0, 500);
  if (!t.id || !title || !Number.isInteger(t.week) || t.week < 1 || t.week > 52) return null;
  return {
    id: String(t.id).slice(0, 100),
    week: t.week,
    category: CATEGORIES.includes(t.category) ? t.category : "others",
    title,
    notes: String(t.notes ?? "").slice(0, 10000),
    day: Number.isInteger(t.day) && t.day >= 0 && t.day <= 6 ? t.day : null,
    time: String(t.time ?? "").slice(0, 10),
    done: t.done === true,
    scope: SCOPES.includes(t.scope) ? t.scope : "week",
    group: t.group ? String(t.group).slice(0, 100) : "",
    custom: t.custom === true,
  };
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
// Trips use "what" for the place, leaves for the reason.
const cleanEntry = (t) => {
  if (!t || typeof t !== "object" || !t.id || !DATE.test(t.start) || !DATE.test(t.end)) return null;
  return { id: String(t.id).slice(0, 100), start: t.start, end: t.end, what: String(t.what ?? "").trim().slice(0, 500) };
};
const cleanEntries = (list) => {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > 1000) return null;
  const out = list.map(cleanEntry);
  return out.includes(null) ? null : out;
};

export const plannerRoutes = Router();
plannerRoutes.use(requireUser);

plannerRoutes.param("year", (req, res, next, value) => {
  const year = Number(value);
  if (!Number.isInteger(year) || year < 2020 || year > 2100) return res.status(400).json({ error: "Enter a valid year." });
  req.year = year;
  next();
});

// tasks is null when this year has never been saved, so the app can start a new plan.
plannerRoutes.get("/:year", async (req, res) => {
  const planner = await Planner.findOne({ user: req.user._id, year: req.year }).lean();
  res.json({ tasks: planner ? planner.tasks : null, trips: planner?.trips ?? [], leaves: planner?.leaves ?? [] });
});

plannerRoutes.put("/:year", async (req, res) => {
  const list = req.body?.tasks;
  if (!Array.isArray(list) || list.length > 20000) return res.status(400).json({ error: "Tasks could not be saved." });
  const tasks = list.map(cleanTask);
  if (tasks.includes(null)) return res.status(400).json({ error: "One of the tasks is not valid." });
  const trips = cleanEntries(req.body.trips);
  const leaves = cleanEntries(req.body.leaves);
  if (!trips || !leaves) return res.status(400).json({ error: "Trips or leaves could not be saved." });
  await Planner.updateOne({ user: req.user._id, year: req.year }, { $set: { tasks, trips, leaves } }, { upsert: true });
  res.json({ ok: true });
});
