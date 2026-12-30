import React from "react";
let KEY = "planner2027";
export const setKey = (key) => { KEY = key; };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 19 }, (_, i) => String(i + 5).padStart(2, "0"));
const timeLabel = (v) => !v ? "" : v === "morning" ? "Morning" : v === "evening" ? "Evening" : (Number(v) % 12 || 12) + (Number(v) < 12 ? " AM" : " PM");
const part = (v) => !v ? "" : v === "morning" || Number(v) < 12 ? "morning" : "evening";
const ICONS = { sun: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5", moon: "M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z", out: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9", back: "M15 5l-7 7 7 7", close: "M6 6l12 12M18 6L6 18", edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4", trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", menu: "M4 6h16M4 12h16M4 18h16", home: "M3 11l9-8 9 8M5 10v10h14V10", week: "M4 5h16v15H4zM4 10h16M8 3v4M16 3v4", add: "M12 5v14M5 12h14", travel: "M3 12l18-8-6 16-4-6-8-2zM11 14l10-10", copy: "M8 8h12v12H8zM4 16V4h12" };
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
  const [doomed, setDoomed] = React.useState(null);
  const [leave, setLeave] = React.useState(false);
  const [finishing, setFinishing] = React.useState(null);
  const first = React.useRef(true);
  const page = inMonth ? "week-" + week : plans || "home";
  React.useEffect(() => {
    document.body.style.overflow = menu || open || adding || doomed || leave || finishing || entry || copyFrom !== null ? "hidden" : "";
  }, [menu, open, adding, doomed, leave, finishing, entry, copyFrom]);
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
  const card = (t) => (
          <li key={t.id} className={"task " + t.category}>
            <input type="checkbox" aria-label={"Done: " + t.title} checked={t.done} onChange={() => t.done ? setTasks(tasks.map((x) => x.id === t.id ? { ...x, done: false } : x)) : setFinishing(t)} />
            <button className="open" onClick={() => { setOpen(t); setDraft(t.notes || ""); }}>{t.title}<small><b>{CATS[t.category]}</b>{t.scope === "year" ? "All year " : t.custom ? "Custom " : ""}{t.day != null ? DAYS[t.day] + " " : ""}{timeLabel(t.time)}{t.notes ? " Has details" : ""}</small></button>
            <button className="del" aria-label={"Delete " + t.title} onClick={() => setDoomed(t)}><Icon name="trash" /></button>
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
      <div className="months">
            {MONTHS.map((_, m) => {
              return (
                <div key={m} className="month-wrap">
                  <button className="month" style={{ "--h": (170 + m * 29) % 360, animationDelay: m * 0.05 + "s" }} onClick={() => { const cur = WEEKS[currentWeek(WEEKS) - 1]; setWeek(cur.month === m ? cur.n : WEEKS.find((x) => x.month === m).n); setInMonth(true); window.scrollTo(0, 0); }}>
                    <em aria-hidden="true">{String(m + 1).padStart(2, "0")}</em>
                    <strong>{MONTHS[m]}</strong>
                    <small>{monthPct(m)}% done</small>
                    <i><u style={{ width: monthPct(m) + "%" }} /></i>
                  </button>
                  <button type="button" className="copy-month" aria-label={"Copy " + MONTHS[m] + " goals to another month"} onClick={() => setCopyFrom(m)}><Icon name="copy" /></button>
                </div>
              );
            })}
          </div>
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
        <button type="button" className="copy-month in-month" aria-label={"Copy " + MONTHS[w.month] + " goals to another month"} onClick={() => setCopyFrom(w.month)}><Icon name="copy" /></button>
        <span className="ring" style={{ "--p": pct(inWeek) }}><i>{pct(inWeek)}%</i></span>
      </div>
      <div className="day">
        <button className={day === null ? "on" : ""} onClick={() => setDay(null)}>All week</button>
        {DAYS.map((d, i) => (
          <button key={d} className={day === i ? "on" : ""} onClick={() => setDay(i)}>{d}<small>{new Date(w.start.getFullYear(), w.start.getMonth(), w.start.getDate() + i).getDate()}</small></button>
        ))}
      </div>
      {day === null ? (
        <ul>{inWeek.map(card)}</ul>
      ) : (<>
        <div className="mode">
          <button className={mode === "parts" ? "on" : ""} onClick={() => setView("parts")}>Morning &amp; evening</button>
          <button className={mode === "hours" ? "on" : ""} onClick={() => setView("hours")}>Hourly</button>
        </div>
        {mode === "parts" ? [["Morning", "morning"], ["Evening", "evening"], ["Anytime", ""]].map(([label, slot]) => (
          <section key={label}>
            <h3 className="slot">{label}</h3>
            <ul>{inDay.filter((t) => part(t.time) === slot).map(card)}</ul>
            <button className="plus" onClick={() => openAdd(day, slot)}>+ Add to {label.toLowerCase()}</button>
          </section>
        )) : (<>
          <ul>{inDay.filter((t) => !/^\d/.test(t.time || "")).map(card)}</ul>
          {HOURS.map((h) => (
            <div className="hour" key={h}>
              <b>{timeLabel(h)}</b>
              <div>
                <ul>{inDay.filter((t) => t.time === h).map(card)}</ul>
                <button className="plus" aria-label={"Add goal at " + timeLabel(h)} onClick={() => openAdd(day, h)}>+ Add</button>
              </div>
            </div>
          ))}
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
      {copyFrom !== null && (
        <div className="shade" onClick={(e) => e.target === e.currentTarget && setCopyFrom(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={"Copy " + MONTHS[copyFrom] + " goals"}>
            <h2>Copy {MONTHS[copyFrom]} goals</h2>
            <p>{tasks.some((t) => WEEKS[t.week - 1]?.month === copyFrom && t.scope !== "year") ? "Choose the month to copy these goals into. Existing goals in that month stay, and year goals are already on every month." : "This month has no goals to copy yet."}</p>
            <div className="chips copy-months">
              {MONTHS.map((name, m) => m === copyFrom ? null : (
                <button type="button" key={name} disabled={!tasks.some((t) => WEEKS[t.week - 1]?.month === copyFrom && t.scope !== "year")} onClick={() => copyMonthGoals(m)}>{name}</button>
              ))}
            </div>
            <div className="sheet-actions">
              <button onClick={() => setCopyFrom(null)}>Cancel</button>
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
