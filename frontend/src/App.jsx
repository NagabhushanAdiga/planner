import React from "react";
let KEY = "planner2027";
export const setKey = (key) => { KEY = key; };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const HOURS = Array.from({ length: 19 }, (_, i) => String(i + 5).padStart(2, "0"));
const timeLabel = (v) => !v ? "" : v === "morning" ? "Morning" : v === "evening" ? "Evening" : (Number(v) % 12 || 12) + (Number(v) < 12 ? " AM" : " PM");
const part = (v) => !v ? "" : v === "morning" || Number(v) < 12 ? "morning" : "evening";
const ICONS = { sun: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5", moon: "M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z", out: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9", back: "M15 5l-7 7 7 7", close: "M6 6l12 12M18 6L6 18", trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13", menu: "M4 6h16M4 12h16M4 18h16", home: "M3 11l9-8 9 8M5 10v10h14V10", week: "M4 5h16v15H4zM4 10h16M8 3v4M16 3v4", add: "M12 5v14M5 12h14" };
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
  const [inMonth, setInMonth] = React.useState(false);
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
  const [taskDay, setTaskDay] = React.useState(null);
  const [time, setTime] = React.useState("");
  const [doomed, setDoomed] = React.useState(null);
  const [leave, setLeave] = React.useState(false);
  const [finishing, setFinishing] = React.useState(null);
  const first = React.useRef(true);
  React.useEffect(() => {
    document.body.style.overflow = menu || open || adding || doomed || leave || finishing ? "hidden" : "";
  }, [menu, open, adding, doomed, leave, finishing]);
  React.useEffect(() => { window.scrollTo(0, 0); }, [inMonth]);
  React.useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    setBusy(true);
    const timer = setTimeout(() => setBusy(false), 500);
    return () => clearTimeout(timer);
  }, [inMonth]);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const start = Date.UTC(year, 0, 1);
  const next = Date.UTC(year + 1, 0, 1);
  const early = today < start;
  const days = Math.max(0, Math.round(((early ? start : next) - today) / 864e5));
  const go = (month, addTask) => {
    if (month) setWeek(currentWeek(WEEKS));
    setInMonth(month); setMenu(false); window.scrollTo(0, 0);
    if (addTask) { setTitle(""); setDraft(""); setAdding(true); }
  };
  React.useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); localStorage.setItem(KEY + "-trips", "1"); } catch {}
    onSave?.(tasks);
  }, [tasks]);
  const w = WEEKS[week - 1];
  const pct = (list) => list.length ? Math.round(100 * list.filter((t) => t.done).length / list.length) : 0;
  const inWeek = tasks.filter((t) => t.week === week);
  const monthPct = (m) => pct(tasks.filter((t) => WEEKS[t.week - 1].month === m));
  const add = () => {
    if (!title.trim()) return;
    setTasks([...tasks, { id: String(Date.now()), week, category: cat, title: title.trim(), notes: draft, day: taskDay, time, done: false }]);
    setAdding(false);
  };
  const inDay = inWeek.filter((t) => t.day === day);
  const openAdd = (d, slot) => { setTitle(""); setDraft(""); setTaskDay(d); setTime(slot); setAdding(true); };
  const card = (t) => (
          <li key={t.id} className={"task " + t.category}>
            <input type="checkbox" aria-label={"Done: " + t.title} checked={t.done} onChange={() => t.done ? setTasks(tasks.map((x) => x.id === t.id ? { ...x, done: false } : x)) : setFinishing(t)} />
            <button className="open" onClick={() => { setOpen(t); setDraft(t.notes || ""); }}>{t.title}<small><b>{CATS[t.category]}</b>{t.day != null ? DAYS[t.day] + " " : ""}{timeLabel(t.time)}{t.notes ? " Has details" : ""}</small></button>
            <button className="del" aria-label={"Delete " + t.title} onClick={() => setDoomed(t)}><Icon name="trash" /></button>
          </li>
  );
  return (
    <div className="app">
    {busy && <div className="veil"><div className="loader" role="status" aria-label="Loading" /></div>}
    <header className={inMonth ? "" : "home"}>
      <span style={{ flex: 1 }}>{inMonth ? MONTHS[w.month] : "My Planner"}</span>
      <button aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}><Icon name={theme === "dark" ? "sun" : "moon"} /></button>
      <button className="menu-btn" aria-label="Open menu" onClick={() => setMenu(true)}><Icon name="menu" /></button>
      {inMonth && <button aria-label="Back to months" onClick={() => setInMonth(false)}><Icon name="back" /></button>}
    </header>
    {menu && <div className="dim" onClick={() => setMenu(false)} />}
    <aside className={menu ? "show" : ""}>
      <div className="brand"><b>{name ? name + "’s " + year : "My " + year}</b><span>{days} {early ? "days to go" : "days left"}</span></div>
      <button className={inMonth ? "" : "current"} onClick={() => go(false)}><i><Icon name="home" /></i>Home</button>
      <button onClick={() => go(true)}><i><Icon name="week" /></i>This week</button>
      <div className="aside-end">
        <div className="aside-credit">
          <span className="aside-credit-mark" aria-hidden="true">NA</span>
          <p>Crafted by<strong>Nagabhushan Adiga</strong></p>
        </div>
        {onLogout && <button className="out" onClick={() => { setMenu(false); setLeave(true); }}><i><Icon name="out" /></i>Log out</button>}
      </div>
    </aside>
    <main>
      {!inMonth && (<>
      <section className="sky">
        <p className="hi">Hi {name}! 🌟</p>
        <p>{early ? "Your amazing year starts in" : "You still have time to shine"}</p>
        <div className="big">{days}<span>days</span></div>
        <progress max="100" value={pct(tasks)} aria-label="Year progress" />
        <p>{tasks.filter((t) => t.done).length} of {tasks.length} tasks done</p>
      </section>
      <div className="months">
            {MONTHS.map((_, m) => {
              return (
                <button key={m} className="month" style={{ "--h": (170 + m * 29) % 360, animationDelay: m * 0.05 + "s" }} onClick={() => { const cur = WEEKS[currentWeek(WEEKS) - 1]; setWeek(cur.month === m ? cur.n : WEEKS.find((x) => x.month === m).n); setInMonth(true); window.scrollTo(0, 0); }}>
                  <em aria-hidden="true">{String(m + 1).padStart(2, "0")}</em>
                  <strong>{MONTHS[m]}</strong>
                  <small>{monthPct(m)}% done</small>
                  <i><u style={{ width: monthPct(m) + "%" }} /></i>
                </button>
              );
            })}
          </div>
      </>)}
      {inMonth && (<>
      <div className="tabs" style={{ "--n": WEEKS.filter((x) => x.month === w.month).length }}>
        {WEEKS.filter((x) => x.month === w.month).map((x) => (
          <button key={x.n} className={x.n === week ? "on" : ""} onClick={() => setWeek(x.n)}><small>Week</small>{x.n}</button>
        ))}
      </div>
      <div className="summary">
        <div><h3>{w.label}</h3><p>{inWeek.filter((t) => t.done).length} of {inWeek.length} tasks done</p></div>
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
                <button className="plus" aria-label={"Add task at " + timeLabel(h)} onClick={() => openAdd(day, h)}>+ Add</button>
              </div>
            </div>
          ))}
        </>)}
      </>)}
      {day === null && !inWeek.length && <p>No tasks this week. Tap Add task to create one.</p>}
      <button className="fab" onClick={() => openAdd(day, "")}><Icon name="add" />Add task</button>
      </>)}
      {open && (
        <div className="shade" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={open.title}>
            <h2>{open.title}</h2>
            <textarea rows="6" autoFocus value={draft} placeholder="Steps, times, amounts, notes" aria-label="Details" onChange={(e) => setDraft(e.target.value)} />
            <div className="sheet-actions">
              <button className="on" onClick={() => { setTasks(tasks.map((x) => x.id === open.id ? { ...x, notes: draft } : x)); setOpen(null); }}>Update details</button>
              <button onClick={() => setOpen(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
      {adding && (
        <div className="shade add-shade" onClick={(e) => e.target === e.currentTarget && setAdding(false)}>
          <div className="drawer" role="dialog" aria-modal="true" aria-label="New task">
            <div className="drawer-bar" aria-hidden="true" />
            <div className="drawer-head">
              <div>
                <h2>New task</h2>
                <p>Week {week}</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setAdding(false)}><Icon name="close" /></button>
            </div>
            <div className="drawer-body">
              <label>Task name<input autoFocus value={title} placeholder="Task name" aria-label="Task name" onChange={(e) => setTitle(e.target.value)} /></label>
              <label>Category<select value={cat} aria-label="Category" onChange={(e) => setCat(e.target.value)}>
                {Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select></label>
              <label>Day<select value={taskDay ?? ""} aria-label="Day" onChange={(e) => setTaskDay(e.target.value === "" ? null : Number(e.target.value))}>
                <option value="">Whole week</option>
                {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select></label>
              <label>Time<select value={time} aria-label="Time" onChange={(e) => setTime(e.target.value)}>
                <option value="">Anytime</option>
                <option value="morning">Morning</option>
                <option value="evening">Evening</option>
                {HOURS.map((h) => <option key={h} value={h}>{timeLabel(h)}</option>)}
              </select></label>
              <label>Details (optional)<textarea rows="3" value={draft} placeholder="Details (optional)" aria-label="Details" onChange={(e) => setDraft(e.target.value)} /></label>
            </div>
            <div className="drawer-foot">
              <button className="save" disabled={!title.trim()} onClick={add}>Add task</button>
            </div>
          </div>
        </div>
      )}
      {doomed && (
        <div className="shade" onClick={(e) => e.target === e.currentTarget && setDoomed(null)}>
          <div className="sheet" role="alertdialog" aria-modal="true" aria-label="Delete task">
            <h2>Delete this task?</h2>
            <p>"{doomed.title}" and its details will be removed. You can't undo this.</p>
            <div className="sheet-actions">
              <button style={{ background: "#be123c", color: "#fff" }} onClick={() => { setTasks(tasks.filter((x) => x.id !== doomed.id)); setDoomed(null); }}>Delete task</button>
              <button autoFocus onClick={() => setDoomed(null)}>Keep task</button>
            </div>
          </div>
        </div>
      )}
      {finishing && (
        <div className="shade" onClick={(e) => e.target === e.currentTarget && setFinishing(null)}>
          <div className="sheet" role="alertdialog" aria-modal="true" aria-label="Mark task done">
            <h2>Mark this done?</h2>
            <p>"{finishing.title}" will be marked complete.</p>
            <div className="sheet-actions">
              <button style={{ background: "#0f766e", color: "#fff" }} onClick={() => { setTasks(tasks.map((x) => x.id === finishing.id ? { ...x, done: true } : x)); setFinishing(null); }}>Mark done</button>
              <button autoFocus onClick={() => setFinishing(null)}>Not yet</button>
            </div>
          </div>
        </div>
      )}
      {leave && (
        <div className="shade out-shade" onClick={(e) => e.target === e.currentTarget && setLeave(false)}>
          <div className="sheet" role="alertdialog" aria-modal="true" aria-label="Log out">
            <h2>Log out?</h2>
            <p>You'll need to log in again to see your planner. Your tasks stay saved.</p>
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
