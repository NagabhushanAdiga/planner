import React from "react";
let KEY = "planner2027";
export const setKey = (key) => { KEY = key; };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 19 }, (_, i) => String(i + 5).padStart(2, "0"));
const timeLabel = (v) => !v ? "" : v === "morning" ? "Morning" : v === "evening" ? "Evening" : (Number(v) % 12 || 12) + (Number(v) < 12 ? " AM" : " PM");
const part = (v) => !v ? "" : v === "morning" || Number(v) < 12 ? "morning" : "evening";
const ICONS = { sun: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5", moon: "M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z", out: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9", back: "M15 5l-7 7 7 7", close: "M6 6l12 12M18 6L6 18", edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4", trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", menu: "M4 6h16M4 12h16M4 18h16", home: "M3 11l9-8 9 8M5 10v10h14V10", week: "M4 5h16v15H4zM4 10h16M8 3v4M16 3v4", add: "M12 5v14M5 12h14", travel: "M3 12l18-8-6 16-4-6-8-2zM11 14l10-10", copy: "M9 9h10v10H9zM5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1", up: "M6 14l6-6 6 6", down: "M6 10l6 6 6-6" };
const Icon = ({ name }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>;
const CATS = { study: "Job / studies", health: "Health", money: "Money", habits: "Habits", travel: "Travel", others: "Others" };
const MONTHS = "January February March April May June July August September October November December".split(" ");
const fmt = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const weeksOf = (year) => {
  const jan4 = new Date(year, 0, 4);
  const dow = jan4.getDay() || 7;
  const monday = new Date(year, 0, 4 - (dow - 1));
  return Array.from({ length: 52 }, (_, i) => {
    const start = new Date(monday);
    start.setDate(monday.getDate() + i * 7);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const mid = new Date(start);
    mid.setDate(start.getDate() + 3);
    return { n: i + 1, month: mid.getMonth(), label: fmt(start) + " to " + fmt(end), start };
  });
};
const load = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};
const currentWeek = (weeks) => {
  const past = weeks.filter((w) => w.start <= new Date());
  return past.length ? past[past.length - 1].n : 1;
};

export default function App({ onSave, onLogout, name, year }) {
  const WEEKS = React.useMemo(() => weeksOf(year), [year]);
  const [tasks, setTasks] = React.useState(load);
  const [week, setWeek] = React.useState(() => currentWeek(WEEKS));
  const [title, setTitle] = React.useState("");
  const [cat, setCat] = React.useState("study");
  const [open, setOpen] = React.useState(null);
  const [draft, setDraft] = React.useState("");
  const [adding, setAdding] = React.useState(false);
  const [closingAdd, setClosingAdd] = React.useState(false);
  const [inMonth, setInMonth] = React.useState(false);
  const [plans, setPlans] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [theme, setTheme] = React.useState(() => {
    try { const saved = localStorage.getItem("planner2027-theme"); if (saved) return saved; } catch {}
    return document.documentElement.dataset.theme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  });
  React.useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("planner2027-theme", theme); } catch {}
  }, [theme]);
  const [day, setDay] = React.useState(null);
  const [mode, setView] = React.useState("parts");
  const [taskDays, setTaskDays] = React.useState([]);
  const [entry, setEntry] = React.useState(null);
  const extras = () => { try { return JSON.parse(localStorage.getItem(KEY + "-extras")) || {}; } catch { return {}; } };
  const [trips, setTrips] = React.useState(() => extras().trips || []);
  const [leaves, setLeaves] = React.useState(() => extras().leaves || []);
  const [time, setTime] = React.useState("");
  const [span, setSpan] = React.useState("week");
  const [addMode, setAddMode] = React.useState("week");
  const [customMonths, setCustomMonths] = React.useState([]);
  const [copyFrom, setCopyFrom] = React.useState(null);
  const [copyTo, setCopyTo] = React.useState(null);
  const [goalDragId, setGoalDragId] = React.useState(null);
  const [goalShift, setGoalShift] = React.useState(0);
  const [monthDrag, setMonthDrag] = React.useState(null);
  const monthDragRef = React.useRef(null);
  const skipMonthClick = React.useRef(false);
  const goalDrag = React.useRef(null);
  const skipGoalClick = React.useRef(false);
  const flipFrom = React.useRef(null);
  const [doomed, setDoomed] = React.useState(null);
  const [leave, setLeave] = React.useState(false);
  const [finishing, setFinishing] = React.useState(null);
  const first = React.useRef(true);
  const page = inMonth ? "week-" + week : plans || "home";
  React.useEffect(() => {
    document.body.style.overflow = menu || open || adding || doomed || leave || finishing || entry || copyFrom !== null || copyTo !== null || goalDragId || monthDrag ? "hidden" : "";
    document.body.classList.toggle("goal-dragging", !!goalDragId);
    document.body.classList.toggle("month-dragging", !!monthDrag);
  }, [menu, open, adding, doomed, leave, finishing, entry, copyFrom, copyTo, goalDragId, monthDrag]);
  React.useEffect(() => { window.scrollTo(0, 0); }, [inMonth, plans]);
  React.useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    setBusy(true);
    const timer = setTimeout(() => setBusy(false), 500);
    return () => clearTimeout(timer);
  }, [page]);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const start = Date.UTC(year, 0, 1);
  const next = Date.UTC(year + 1, 0, 1);
  const early = today < start;
  const days = Math.max(0, Math.round(((early ? start : next) - today) / 864e5));
  const go = (month, addTask) => {
    if (month) setWeek(currentWeek(WEEKS));
    setInMonth(month); setPlans(false); setMenu(false); window.scrollTo(0, 0);
    if (addTask) { setTitle(""); setDraft(""); setAdding(true); }
  };
  React.useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); localStorage.setItem(KEY + "-trips", "1"); localStorage.setItem(KEY + "-extras", JSON.stringify({ trips, leaves })); } catch {}
    onSave?.(tasks, trips, leaves);
  }, [tasks, trips, leaves]);
  const w = WEEKS[week - 1];
  const pct = (list) => list.length ? Math.round(100 * list.filter((t) => t.done).length / list.length) : 0;
  const inWeek = tasks.filter((t) => t.week === week);
  const monthPct = (m) => pct(tasks.filter((t) => WEEKS[t.week - 1].month === m));
  const monthCount = (m) => tasks.filter((t) => WEEKS[t.week - 1]?.month === m).length;
  const monthCopyable = (m) => tasks.some((t) => WEEKS[t.week - 1]?.month === m && t.scope !== "year");
  const monthAt = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest("[data-month]");
    return el ? Number(el.dataset.month) : null;
  };
  const stopMonthDrag = () => {
    if (monthDragRef.current?.timer) clearTimeout(monthDragRef.current.timer);
    monthDragRef.current?.disarm?.();
    monthDragRef.current = null;
    setMonthDrag(null);
  };
  const startMonthDrag = (m, e) => {
    if (e.button || !monthCopyable(m)) return;
    const move = (ev) => moveMonthDrag(ev);
    const up = (ev) => endMonthDrag(ev);
    const disarm = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    monthDragRef.current = { from: m, pointer: e.pointerId, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, active: false, touch: e.pointerType !== "mouse", timer: null, disarm };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    if (monthDragRef.current.touch) {
      monthDragRef.current.timer = setTimeout(() => {
        if (!monthDragRef.current || monthDragRef.current.from !== m) return;
        monthDragRef.current.active = true;
        setMonthDrag({ from: m, x: monthDragRef.current.x, y: monthDragRef.current.y, over: null });
      }, 380);
    }
  };
  const moveMonthDrag = (e) => {
    const d = monthDragRef.current;
    if (!d || d.pointer !== e.pointerId) return;
    d.x = e.clientX;
    d.y = e.clientY;
    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    if (!d.active) {
      if (d.touch) {
        if (dist > 12) stopMonthDrag();
        return;
      }
      if (dist < 8) return;
      d.active = true;
    }
    e.preventDefault();
    const over = monthAt(e.clientX, e.clientY);
    setMonthDrag({ from: d.from, x: e.clientX, y: e.clientY, over: over === d.from ? null : over });
  };
  const endMonthDrag = (e) => {
    const d = monthDragRef.current;
    if (!d || d.pointer !== e.pointerId) return;
    const dragged = d.active;
    const from = d.from;
    const over = dragged ? monthAt(e.clientX, e.clientY) : null;
    stopMonthDrag();
    if (!dragged) return;
    skipMonthClick.current = true;
    if (over != null && over !== from && monthCopyable(from)) {
      setCopyFrom(from);
      setCopyTo(over);
    }
  };
  const openMonth = (m) => {
    if (skipMonthClick.current) { skipMonthClick.current = false; return; }
    const cur = WEEKS[currentWeek(WEEKS) - 1];
    setWeek(cur.month === m ? cur.n : WEEKS.find((x) => x.month === m).n);
    setInMonth(true);
    window.scrollTo(0, 0);
  };
  const placeGoal = (fromId, toId, ids) => {
    if (!fromId || !toId || fromId === toId) return;
    flipFrom.current = new Map([...document.querySelectorAll("[data-goal]")].map((el) => [el.dataset.goal, el.getBoundingClientRect().top]));
    setTasks((cur) => {
      const order = (ids || []).filter((id) => cur.some((t) => t.id === id));
      const from = order.indexOf(fromId);
      if (from < 0 || !order.includes(toId)) return cur;
      const to = order.indexOf(toId);
      const nextOrder = [...order];
      const [item] = nextOrder.splice(from, 1);
      nextOrder.splice(to, 0, item);
      const byId = new Map(cur.map((t) => [t.id, t]));
      const slots = cur.flatMap((t, i) => order.includes(t.id) ? [i] : []);
      const next = [...cur];
      slots.forEach((slot, i) => { next[slot] = byId.get(nextOrder[i]); });
      return next;
    });
  };
  const stopGoalDrag = () => {
    if (goalDrag.current?.timer) clearTimeout(goalDrag.current.timer);
    goalDrag.current?.disarm?.();
    goalDrag.current = null;
    flipFrom.current = null;
    setGoalDragId(null);
    setGoalShift(0);
  };
  const startGoalDrag = (ids, id, e) => {
    if (e.button || ids.length < 2) return;
    stopGoalDrag();
    const move = (ev) => moveGoalDrag(ev);
    const up = (ev) => endGoalDrag(ev);
    const disarm = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    goalDrag.current = { id, pointer: e.pointerId, ids, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, active: false, touch: e.pointerType === "touch", timer: null, over: null, disarm };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    if (goalDrag.current.touch) {
      goalDrag.current.timer = setTimeout(() => {
        if (!goalDrag.current || goalDrag.current.id !== id) return;
        goalDrag.current.active = true;
        setGoalDragId(id);
      }, 420);
    }
  };
  const goalApi = React.useRef(null);
  goalApi.current = startGoalDrag;
  React.useEffect(() => {
    const down = (e) => {
      if (e.target.closest("input, .del, .fab, .shade, header, aside, .sheet")) return;
      const card = e.target.closest("[data-goal]");
      if (!card?.parentElement) return;
      const ids = [...card.parentElement.querySelectorAll(":scope > [data-goal]")].map((el) => el.dataset.goal);
      goalApi.current(ids, card.dataset.goal, e);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, []);
  const moveGoalDrag = (e) => {
    const d = goalDrag.current;
    if (!d || d.pointer !== e.pointerId) return;
    d.x = e.clientX;
    d.y = e.clientY;
    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    if (!d.active) {
      if (d.touch) {
        if (dist > 12) stopGoalDrag();
        return;
      }
      if (dist < 8) return;
      d.active = true;
      setGoalDragId(d.id);
    }
    e.preventDefault();
    setGoalShift(e.clientY - d.startY);
    const dragged = document.querySelector(`[data-goal="${d.id}"]`);
    if (dragged) dragged.style.pointerEvents = "none";
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-goal]")?.dataset.goal;
    if (dragged) dragged.style.pointerEvents = "";
    if (over && d.ids.includes(over) && over !== d.id && over !== d.over) {
      d.over = over;
      placeGoal(d.id, over, d.ids);
    }
  };
  const endGoalDrag = (e) => {
    const d = goalDrag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (d.active) skipGoalClick.current = true;
    stopGoalDrag();
  };
  React.useLayoutEffect(() => {
    const first = flipFrom.current;
    if (!first || !goalDragId) return;
    flipFrom.current = null;
    document.querySelectorAll("[data-goal]").forEach((el) => {
      if (el.dataset.goal === goalDragId) return;
      const prev = first.get(el.dataset.goal);
      if (prev == null) return;
      const dy = prev - el.getBoundingClientRect().top;
      if (!dy) return;
      el.style.transition = "none";
      el.style.transform = "translateY(" + dy + "px)";
      requestAnimationFrame(() => {
        el.style.transition = "transform .22s ease";
        el.style.transform = "";
      });
    });
  }, [tasks, goalDragId]);
  const monthWeeks = (m) => WEEKS.filter((x) => x.month === m).map((x) => x.n);
  const add = () => {
    if (!title.trim()) return;
    if (addMode === "custom" && !customMonths.length) return;
    const stamp = Date.now();
    const picked = taskDays.length ? [...taskDays].sort() : [null];
    const weeks = addMode === "custom"
      ? customMonths.flatMap(monthWeeks)
      : span === "year" || addMode === "year"
        ? WEEKS.map((x) => x.n)
        : span === "month"
          ? monthWeeks(WEEKS[week - 1].month)
          : [week];
    const scope = addMode === "custom" ? "custom" : addMode === "year" || span === "year" ? "year" : span === "month" ? "month" : "week";
    const group = weeks.length > 1 || addMode !== "week" ? String(stamp) : "";
    const base = { category: cat, title: title.trim(), notes: draft, time, done: false, scope, group, custom: addMode === "custom" };
    const next = [];
    weeks.forEach((wk) => picked.forEach((d, i) => next.push({ ...base, id: stamp + "-" + wk + "-" + i, week: wk, day: d })));
    setTasks([...tasks, ...next]);
    setClosingAdd(true);
  };
  const openGoalForm = (mode, d, slot) => {
    setAddMode(mode);
    setSpan(mode === "year" ? "year" : "week");
    setCustomMonths(mode === "custom" ? [WEEKS[currentWeek(WEEKS) - 1].month] : []);
    setTitle("");
    setDraft("");
    setTaskDays(d == null ? [] : [d]);
    setTime(slot || "");
    setAdding(true);
  };
  const groupsOf = (pred) => {
    const map = new Map();
    tasks.filter(pred).forEach((t) => {
      const key = t.group || t.id;
      if (!map.has(key)) map.set(key, { ...t, total: 0, doneCount: 0, months: [] });
      const g = map.get(key);
      g.total += 1;
      if (t.done) g.doneCount += 1;
      const m = WEEKS[t.week - 1]?.month;
      if (m != null && !g.months.includes(m)) g.months.push(m);
    });
    return [...map.values()];
  };
  const copyMonthGoals = (to) => {
    const fromWeeks = WEEKS.filter((x) => x.month === copyFrom);
    const toWeeks = WEEKS.filter((x) => x.month === to);
    const source = tasks.filter((t) => fromWeeks.some((w) => w.n === t.week) && t.scope !== "year");
    if (!source.length) {
      setCopyTo(null);
      setCopyFrom(null);
      return;
    }
    const stamp = Date.now();
    const copies = [];
    const place = (tw, sw, offset) => {
      source.filter((t) => t.week === sw.n).forEach((t, j) => {
        copies.push({ ...t, id: stamp + "-" + tw.n + "-" + offset + "-" + j, week: tw.n, done: false, scope: t.custom ? "custom" : "week", group: t.group ? stamp + "-" + t.group : "" });
      });
    };
    toWeeks.forEach((tw, i) => place(tw, fromWeeks[Math.min(i, fromWeeks.length - 1)], i));
    fromWeeks.slice(toWeeks.length).forEach((sw, i) => place(toWeeks[toWeeks.length - 1], sw, toWeeks.length + i));
    setTasks([...tasks, ...copies]);
    setCopyTo(null);
    setCopyFrom(null);
  };
  const toggleDay = (i) => setTaskDays((cur) => cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]);
  const pickDays = (list) => setTaskDays((cur) => list.every((i) => cur.includes(i)) && cur.length === list.length ? [] : list);
  const WEEKDAYS = [0, 1, 2, 3, 4];
  const WEEKEND = [5, 6];
  const same = (a, b) => a.length === b.length && b.every((i) => a.includes(i));
  const inDay = inWeek.filter((t) => t.day === day);
  const openAdd = (d, slot) => openGoalForm("week", d, slot);
  const showDate = (s) => fmt(new Date(s + "T00:00:00"));
  const saveEntry = () => {
    const { kind, id, start, end, what } = entry;
    const item = { id: id || String(Date.now()), start, end, what: what.trim() };
    const [list, setList] = kind === "trip" ? [trips, setTrips] : [leaves, setLeaves];
    setList(id ? list.map((x) => x.id === id ? item : x) : [...list, item]);
    setEntry(null);
  };
  const valid = entry && entry.start && entry.end && entry.end >= entry.start && entry.what.trim();
  const plan = (kind, heading, list, setList, label) => (<>
    <section className="plan">
      <ul>
        {[...list].sort((a, b) => a.start.localeCompare(b.start)).map((x) => (
          <li key={x.id} className={"entry " + kind}>
            {kind === "trip" && <i className="trip-icon" aria-hidden="true"><Icon name="travel" /></i>}
            <span><b>{x.what}</b><small>{showDate(x.start)} to {showDate(x.end)}</small></span>
            <button aria-label={"Edit " + x.what} onClick={() => setEntry({ kind, ...x })}><Icon name="edit" /></button>
            <button aria-label={"Delete " + x.what} onClick={() => window.confirm("Delete \"" + x.what + "\"?") && setList(list.filter((y) => y.id !== x.id))}><Icon name="trash" /></button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="plan-empty">No {label}s yet. Tap Add {label} below.</p>}
    </section>
    <button className="fab" onClick={() => setEntry({ kind, id: "", start: "", end: "", what: "" })}><Icon name="add" />Add {label}</button>
  </>);
  const card = (list) => (t) => (
          <li key={t.id} data-goal={t.id} className={"task " + t.category + (goalDragId === t.id ? " dragging" : "")} style={goalDragId === t.id ? { "--dy": goalShift + "px" } : undefined}>
            <input type="checkbox" aria-label={"Done: " + t.title} checked={t.done} onChange={() => t.done ? setTasks(tasks.map((x) => x.id === t.id ? { ...x, done: false } : x)) : setFinishing(t)} />
            <button type="button" className="open" onClick={() => { if (skipGoalClick.current) { skipGoalClick.current = false; return; } setOpen(t); setDraft(t.notes || ""); }}>{t.title}<small><b>{CATS[t.category]}</b>{t.scope === "year" ? "All year " : t.custom ? "Custom " : ""}{t.day != null ? DAYS[t.day] + " " : ""}{timeLabel(t.time)}{t.notes ? " Has details" : ""}</small></button>
            <button type="button" className="del" aria-label={"Delete " + t.title} onClick={() => setDoomed(t)}><Icon name="trash" /></button>
          </li>
  );
  return (
    <div className="app">
    {busy && <div className="veil"><div className="loader" role="status" aria-label="Loading" /></div>}
    <header className={inMonth || plans ? "" : "home"}>
      <span style={{ flex: 1 }}>{plans === "trip" ? "Trips planned" : plans === "leave" ? "Leaves applied" : plans === "custom" ? "Custom goals" : plans === "year" ? "Year goals" : inMonth ? MONTHS[w.month] : "My Planner"}</span>
      <button aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}><Icon name={theme === "dark" ? "sun" : "moon"} /></button>
      <button className="menu-btn" aria-label="Open menu" aria-expanded={menu} aria-controls="planner-menu" onClick={() => setMenu(true)}><Icon name="menu" /></button>
      {(inMonth || plans) && <button aria-label="Back" onClick={() => { setInMonth(false); setPlans(false); }}><Icon name="back" /></button>}
    </header>
    {menu && <div className="dim" onClick={() => setMenu(false)} />}
    <aside id="planner-menu" className={menu ? "show" : ""}>
      <div className="brand">
        <button className="aside-close" aria-label="Close menu" onClick={() => setMenu(false)}><Icon name="close" /></button>
        <b>{name ? name + "’s " + year : "My " + year}</b><span>{days} {early ? "days to go" : "days left"}</span>
      </div>
      <button className={inMonth || plans ? "" : "current"} onClick={() => go(false)}><i><Icon name="home" /></i>Home</button>
      <button onClick={() => go(true)}><i><Icon name="week" /></i>This week</button>
      <button className={plans === "trip" ? "current" : ""} onClick={() => { setInMonth(false); setPlans("trip"); setMenu(false); window.scrollTo(0, 0); }}><i><Icon name="travel" /></i>Trips planned</button>
      <button className={plans === "leave" ? "current" : ""} onClick={() => { setInMonth(false); setPlans("leave"); setMenu(false); window.scrollTo(0, 0); }}><i><Icon name="week" /></i>Leaves applied</button>
      <button className={plans === "custom" ? "current" : ""} onClick={() => { setInMonth(false); setPlans("custom"); setMenu(false); window.scrollTo(0, 0); }}><i><Icon name="add" /></i>Custom goals</button>
      <button className={plans === "year" ? "current" : ""} onClick={() => { setInMonth(false); setPlans("year"); setMenu(false); window.scrollTo(0, 0); }}><i><Icon name="week" /></i>Year goals</button>
      <div className="aside-end">
        <div className="aside-credit">
          <span className="aside-credit-mark" aria-hidden="true">NA</span>
          <p>Crafted by<strong>Nagabhushan Adiga</strong></p>
        </div>
        {onLogout && <button className="out" onClick={() => { setMenu(false); setLeave(true); }}><i><Icon name="out" /></i>Log out</button>}
      </div>
    </aside>
    <main>
      {!inMonth && !plans && (<>
      <section className="sky">
        <p className="sky-kicker">Your {year} planner</p>
        <p className="hi">Hi {name}! 🌟</p>
        <p className="sky-message">{early ? "Your amazing year starts in" : "You still have time to shine"}</p>
        <div className="big">{days}<span>days</span></div>
        <div className="sky-progress">
          <div className="sky-progress-label"><span>Goal progress</span><strong>{tasks.filter((t) => t.done).length} of {tasks.length} {tasks.length === 1 ? "goal" : "goals"} done</strong></div>
          <progress max="100" value={pct(tasks)} aria-label="Year progress" />
        </div>
      </section>
      <div className="plan-cards">
        <button className="month plan-link" onClick={() => setPlans("trip")}><em aria-hidden="true">✈️</em><strong>Trips planned</strong><small>{trips.length} {trips.length === 1 ? "trip" : "trips"}</small></button>
        <button className="month plan-link" onClick={() => setPlans("leave")}><em aria-hidden="true">🌴</em><strong>Leaves applied</strong><small>{leaves.length} {leaves.length === 1 ? "leave" : "leaves"}</small></button>
        <button className="month plan-link" onClick={() => setPlans("custom")}><em aria-hidden="true">✨</em><strong>Custom goals</strong><small>{groupsOf((t) => t.custom).length} {groupsOf((t) => t.custom).length === 1 ? "goal" : "goals"}</small></button>
        <button className="month plan-link" onClick={() => setPlans("year")}><em aria-hidden="true">🎯</em><strong>Set goal for year</strong><small>{groupsOf((t) => t.scope === "year" && !t.custom).length} for the whole year</small></button>
      </div>
      {tasks.some((t) => t.scope !== "year") && <p className="drag-hint">Drag a month onto another month to copy its goals.</p>}
      <div className="months">
            {MONTHS.map((_, m) => {
              return (
                <div key={m} data-month={m} className={"month-wrap" + (monthDrag?.from === m ? " dragging" : "") + (monthDrag?.over === m ? " drop" : "")} style={{ "--h": (170 + m * 29) % 360, animationDelay: m * 0.05 + "s" }}>
                  <button className="month" onPointerDown={(e) => startMonthDrag(m, e)} onClick={() => openMonth(m)}>
                    <em aria-hidden="true">{String(m + 1).padStart(2, "0")}</em>
                    <strong>{MONTHS[m]}</strong>
                    <small>{monthCount(m)} {monthCount(m) === 1 ? "goal" : "goals"} · {monthPct(m)}% done</small>
                    <i><u style={{ width: monthPct(m) + "%" }} /></i>
                  </button>
                </div>
              );
            })}
          </div>
      {monthDrag && <div className="drag-ghost" style={{ left: monthDrag.x, top: monthDrag.y, "--h": (170 + monthDrag.from * 29) % 360 }}>{MONTHS[monthDrag.from]}</div>}
      </>)}
      {plans === "trip" && plan("trip", "Trips planned ✈️", trips, setTrips, "trip")}
      {plans === "leave" && plan("leave", "Leaves applied 🌴", leaves, setLeaves, "leave")}
      {(plans === "custom" || plans === "year") && (() => {
        const yearPage = plans === "year";
        const list = groupsOf(yearPage ? (t) => t.scope === "year" && !t.custom : (t) => t.custom);
        return (<>
          <section className="plan">
            <ul>
              {list.map((g) => (
                <li key={g.group || g.id} className="entry">
                  <span>
                    <b>{g.title}</b>
                    <small>{CATS[g.category]} · {g.doneCount} of {g.total} done{yearPage ? " · all year" : " · " + g.months.map((m) => MONTHS[m].slice(0, 3)).join(", ")}</small>
                  </span>
                  <button aria-label={"Delete " + g.title} onClick={() => window.confirm("Delete \"" + g.title + "\" from " + (yearPage ? "the whole year" : "every selected month") + "?") && setTasks(tasks.filter((t) => (g.group ? t.group !== g.group : t.id !== g.id)))}><Icon name="trash" /></button>
                </li>
              ))}
            </ul>
            {!list.length && <p className="plan-empty">{yearPage ? "No year goals yet. Tap Set goal for year below." : "No custom goals yet. Tap Add custom goal below."}</p>}
          </section>
          <button className="fab" onClick={() => openGoalForm(yearPage ? "year" : "custom")}><Icon name="add" />{yearPage ? "Set goal for year" : "Add custom goal"}</button>
        </>);
      })()}
      {inMonth && (<>
      <div className="tabs" style={{ "--n": WEEKS.filter((x) => x.month === w.month).length }}>
        {WEEKS.filter((x) => x.month === w.month).map((x) => (
          <button key={x.n} className={x.n === week ? "on" : ""} onClick={() => setWeek(x.n)}><small>Week</small>{x.n}</button>
        ))}
      </div>
      <div className="summary">
        <div><h3>{w.label}</h3><p>{inWeek.filter((t) => t.done).length} of {inWeek.length} {inWeek.length === 1 ? "goal" : "goals"} done</p></div>
        <span className="ring" style={{ "--p": pct(inWeek) }}><i>{pct(inWeek)}%</i></span>
      </div>
      <div className="day">
        <button className={day === null ? "on" : ""} onClick={() => setDay(null)}>All week</button>
        {DAYS.map((d, i) => (
          <button key={d} className={day === i ? "on" : ""} onClick={() => setDay(i)}>{d}<small>{new Date(w.start.getFullYear(), w.start.getMonth(), w.start.getDate() + i).getDate()}</small></button>
        ))}
      </div>
      {day === null ? (
        <ul>{inWeek.map(card(inWeek))}</ul>
      ) : (<>
        <div className="mode">
          <button className={mode === "parts" ? "on" : ""} onClick={() => setView("parts")}>Morning &amp; evening</button>
          <button className={mode === "hours" ? "on" : ""} onClick={() => setView("hours")}>Hourly</button>
        </div>
        {mode === "parts" ? [["Morning", "morning"], ["Evening", "evening"], ["Anytime", ""]].map(([label, slot]) => {
          const list = inDay.filter((t) => part(t.time) === slot);
          return (
          <section key={label}>
            <h3 className="slot">{label}</h3>
            <ul>{list.map(card(list))}</ul>
            <button className="plus" onClick={() => openAdd(day, slot)}>+ Add to {label.toLowerCase()}</button>
          </section>
          );
        }) : (<>
          <ul>{inDay.filter((t) => !/^\d/.test(t.time || "")).map(card(inDay.filter((t) => !/^\d/.test(t.time || ""))))}</ul>
          {HOURS.map((h) => {
            const list = inDay.filter((t) => t.time === h);
            return (
            <div className="hour" key={h}>
              <b>{timeLabel(h)}</b>
              <div>
                <ul>{list.map(card(list))}</ul>
                <button className="plus" aria-label={"Add goal at " + timeLabel(h)} onClick={() => openAdd(day, h)}>+ Add</button>
              </div>
            </div>
            );
          })}
        </>)}
      </>)}
      {day === null && !inWeek.length && <p>No goals this week. Tap Add goal to create one.</p>}
      <button className="fab" onClick={() => openAdd(day, "")}><Icon name="add" />Add goal</button>
      </>)}
      {open && (
        <div className="shade" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={open.title}>
            <h2>{open.title}</h2>
            <textarea rows="6" autoFocus value={draft} placeholder="Steps, times, amounts, notes" aria-label="Details" onChange={(e) => setDraft(e.target.value)} />
            <div className="sheet-actions">
              <button className="on" onClick={() => { setTasks(tasks.map((x) => (open.group ? x.group === open.group : x.id === open.id) ? { ...x, notes: draft } : x)); setOpen(null); }}>Update details</button>
              <button onClick={() => setOpen(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      {adding && (
        <div className={"shade add-shade goal-shade" + (closingAdd ? " closing" : "")} onClick={(e) => e.target === e.currentTarget && setClosingAdd(true)}>
          <div className="drawer" role="dialog" aria-modal="true" aria-label="New goal" onAnimationEnd={(e) => {
            if (e.target === e.currentTarget && closingAdd && e.animationName === "slideRight") {
              setAdding(false);
              setClosingAdd(false);
            }
          }}>
            <div className="drawer-bar" aria-hidden="true" />
            <div className="drawer-head">
              <div>
                <h2>{addMode === "year" ? "Year goal" : addMode === "custom" ? "Custom goal" : "New goal"}</h2>
                <p>{addMode === "year" || span === "year" ? "Applies to the whole year" : addMode === "custom" ? "Pick the months this goal covers" : span === "month" ? MONTHS[w.month] : "Week " + week}</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setClosingAdd(true)}><Icon name="close" /></button>
            </div>
            <div className="drawer-body">
              <label>Goal name<input autoFocus={window.matchMedia("(hover: hover) and (pointer: fine)").matches} value={title} placeholder="Goal name" aria-label="Goal name" onChange={(e) => setTitle(e.target.value)} /></label>
              <label>Category<select value={cat} aria-label="Category" onChange={(e) => setCat(e.target.value)}>
                {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></label>
              {addMode === "week" && inMonth && (
                <div className="field" role="group" aria-label="Apply to">Apply to
                  <div className="chips">
                    <button type="button" className={span === "week" ? "on" : ""} onClick={() => setSpan("week")}>This week</button>
                    <button type="button" className={span === "month" ? "on" : ""} onClick={() => setSpan("month")}>This month</button>
                    <button type="button" className={span === "year" ? "on" : ""} onClick={() => setSpan("year")}>All year</button>
                  </div>
                </div>
              )}
              {addMode === "custom" && (
                <div className="field" role="group" aria-label="Months">Months
                  <div className="chips">
                    <button type="button" className={customMonths.length === 12 ? "on" : ""} onClick={() => setCustomMonths(customMonths.length === 12 ? [] : MONTHS.map((_, m) => m))}>All year</button>
                    {MONTHS.map((name, m) => (
                      <button type="button" key={name} aria-pressed={customMonths.includes(m)} className={customMonths.includes(m) ? "on" : ""} onClick={() => setCustomMonths((cur) => cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m])}>{name.slice(0, 3)}</button>
                    ))}
                  </div>
                </div>
              )}
              <div className="field" role="group" aria-label="Days">Days
                <div className="chips">
                  <button type="button" className={!taskDays.length ? "on" : ""} onClick={() => setTaskDays([])}>Whole week</button>
                  <button type="button" className={same(taskDays, WEEKDAYS) ? "on" : ""} onClick={() => pickDays(WEEKDAYS)}>Weekdays</button>
                  <button type="button" className={same(taskDays, WEEKEND) ? "on" : ""} onClick={() => pickDays(WEEKEND)}>Weekend</button>
                </div>
                <div className="chips">
                  {DAYS.map((d, i) => <button type="button" key={d} aria-pressed={taskDays.includes(i)} className={taskDays.includes(i) ? "on" : ""} onClick={() => toggleDay(i)}>{d}</button>)}
                </div>
              </div>
              <label>Time<select value={time} aria-label="Time" onChange={(e) => setTime(e.target.value)}>
                <option value="">Anytime</option>
                <option value="morning">Morning</option>
                <option value="evening">Evening</option>
                {HOURS.map((h) => <option key={h} value={h}>{timeLabel(h)}</option>)}
              </select></label>
              <label>Details (optional)<textarea rows="3" value={draft} placeholder="Details (optional)" aria-label="Details" onChange={(e) => setDraft(e.target.value)} /></label>
            </div>
            <div className="drawer-foot">
              <button className="save" disabled={!title.trim() || closingAdd || (addMode === "custom" && !customMonths.length)} onClick={add}>{addMode === "year" ? "Set goal for year" : "Add goal"}</button>
            </div>
          </div>
        </div>
      )}
      {entry && (
        <div className="shade add-shade" onClick={(e) => e.target === e.currentTarget && setEntry(null)}>
          <div className="drawer" role="dialog" aria-modal="true" aria-label={entry.kind === "trip" ? "Trip" : "Leave"}>
            <div className="drawer-bar" aria-hidden="true" />
            <div className="drawer-head">
              <div><h2>{entry.id ? "Edit " : "New "}{entry.kind === "trip" ? "trip" : "leave"}</h2></div>
              <button type="button" aria-label="Close" onClick={() => setEntry(null)}><Icon name="close" /></button>
            </div>
            <div className="drawer-body">
              <label>Start date<input type="date" value={entry.start} onChange={(e) => setEntry({ ...entry, start: e.target.value, end: entry.end && entry.end < e.target.value ? e.target.value : entry.end })} /></label>
              <label>End date<input type="date" min={entry.start} value={entry.end} onChange={(e) => setEntry({ ...entry, end: e.target.value })} /></label>
              <label>{entry.kind === "trip" ? "Place" : "Reason"}<input value={entry.what} placeholder={entry.kind === "trip" ? "Place" : "Reason"} onChange={(e) => setEntry({ ...entry, what: e.target.value })} /></label>
            </div>
            <div className="drawer-foot">
              <button className="save" disabled={!valid} onClick={saveEntry}>{entry.id ? "Save" : "Add"}</button>
            </div>
          </div>
        </div>
      )}
      {doomed && (
        <div className="shade" onClick={(e) => e.target === e.currentTarget && setDoomed(null)}>
          <div className="sheet" role="alertdialog" aria-modal="true" aria-label="Delete goal">
            <h2>Delete this goal?</h2>
            <p>"{doomed.title}" and its details will be removed. You can't undo this.</p>
            <div className="sheet-actions">
              <button style={{ background: "#be123c", color: "#fff" }} onClick={() => { setTasks(tasks.filter((x) => x.id !== doomed.id)); setDoomed(null); }}>Delete goal</button>
              <button autoFocus onClick={() => setDoomed(null)}>Keep goal</button>
            </div>
          </div>
        </div>
      )}
      {finishing && (
        <div className="shade" onClick={(e) => e.target === e.currentTarget && setFinishing(null)}>
          <div className="sheet" role="alertdialog" aria-modal="true" aria-label="Mark goal done">
            <h2>Mark this done?</h2>
            <p>"{finishing.title}" will be marked complete.</p>
            <div className="sheet-actions">
              <button style={{ background: "#0f766e", color: "#fff" }} onClick={() => { setTasks(tasks.map((x) => x.id === finishing.id ? { ...x, done: true } : x)); setFinishing(null); }}>Mark done</button>
              <button autoFocus onClick={() => setFinishing(null)}>Not yet</button>
            </div>
          </div>
        </div>
      )}
      {copyFrom !== null && copyTo === null && (
        <div className="shade" onClick={(e) => e.target === e.currentTarget && setCopyFrom(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={"Copy " + MONTHS[copyFrom] + " goals"}>
            <h2>Copy {MONTHS[copyFrom]} goals</h2>
            <p>Choose the month to copy these goals into. Existing goals in that month stay, and year goals are already on every month.</p>
            <div className="chips copy-months">
              {MONTHS.map((name, m) => m === copyFrom ? null : (
                <button type="button" key={name} onClick={() => setCopyTo(m)}>{name}</button>
              ))}
            </div>
            <div className="sheet-actions">
              <button onClick={() => setCopyFrom(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      {copyFrom !== null && copyTo !== null && (
        <div className="shade" style={{ zIndex: 30 }} onClick={(e) => e.target === e.currentTarget && (setCopyTo(null), setCopyFrom(null))}>
          <div className="sheet" role="alertdialog" aria-modal="true" aria-label="Confirm copy">
            <h2>Copy these goals?</h2>
            <p>Copy {MONTHS[copyFrom]} goals into {MONTHS[copyTo]}? Goals already in {MONTHS[copyTo]} will stay.</p>
            <div className="sheet-actions">
              <button className="on" onClick={() => copyMonthGoals(copyTo)}>Copy goals</button>
              <button autoFocus onClick={() => { setCopyTo(null); setCopyFrom(null); }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      {leave && (
        <div className="shade out-shade" onClick={(e) => e.target === e.currentTarget && setLeave(false)}>
          <div className="sheet" role="alertdialog" aria-modal="true" aria-label="Log out">
            <h2>Log out?</h2>
            <p>You'll need to log in again to see your planner. Your goals stay saved.</p>
            <div className="sheet-actions">
              <button style={{ background: "#be123c", color: "#fff" }} onClick={onLogout}>Log out</button>
              <button autoFocus onClick={() => setLeave(false)}>Stay</button>
            </div>
          </div>
        </div>
      )}
    </main>
    </div>
  );
}
