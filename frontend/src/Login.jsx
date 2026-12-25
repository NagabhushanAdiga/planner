import React from "react";
import SyncedApp from "./SyncedApp.jsx";
import { api } from "./api.js";

const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) || fallback; } catch { return fallback; } };
const suggestedYear = () => {
  const now = new Date();
  return now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
};
const profileOf = (user) => {
  const saved = read("planner-profile:" + user, null) ?? read("planner2027-name:" + user, null);
  if (!saved) return { name: "", year: 0 };
  if (typeof saved === "string") return { name: saved, year: 0 };
  return { name: saved.name || "", year: Number(saved.year) || 0 };
};

function Welcome({ account, onLogout }) {
  const { user } = account;
  const thisYear = new Date().getFullYear();
  const [form, setForm] = React.useState(() => {
    if (account.name && account.year) return { name: account.name, year: account.year };
    const old = profileOf(user);
    return { name: account.name || old.name, year: old.year >= thisYear ? old.year : suggestedYear() };
  });
  const [step, setStep] = React.useState(account.name && account.year ? "done" : "ask");
  const [msg, setMsg] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const yearOk = Number.isInteger(Number(form.year)) && form.year >= thisYear && form.year <= 2100;
  if (step === "done") return <SyncedApp user={user} name={form.name} year={Number(form.year)} onLogout={onLogout} />;
  const submit = async () => {
    const name = form.name.trim();
    const year = Number(form.year);
    if (!name || !yearOk || busy) return;
    setBusy(true);
    try { await api("/auth/me", "PUT", { name, year }); } catch (error) { return error.status === 401 ? onLogout() : setMsg(error.message); } finally { setBusy(false); }
    setForm({ name, year });
    setStep("cheer");
  };
  return (
    <div className="wel" data-year={form.year || "YEAR"}>
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: step === "cheer" ? 40 : 14 }, (_, i) => <i key={step + i} style={{ left: (i * 37) % 100 + "%", background: "hsl(" + i * 47 + " 90% 65%)", animationDelay: (i % 9) * 0.3 + "s" }} />)}
      </div>
      {step === "ask" ? (
        <div className="wel-box card" key="ask">
          <div className="orbit" aria-hidden="true">
            <b>{form.name.trim() ? form.name.trim()[0].toUpperCase() : "👋"}</b>
            <span>🎯</span><span>💪</span><span>✈️</span>
          </div>
          <h1>{form.name.trim() ? "Hi " + form.name.trim() + "!" : "Let’s set up your year"}</h1>
          <p>{form.name.trim() ? "Which year are you planning for?" : "Your name and the year this plan is for."}</p>
          <label className="wel-label">
            Your name
            <input maxLength="30" autoCapitalize="words" autoComplete="given-name" placeholder="Type your name" aria-label="Your name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </label>
          <label className="wel-label">
            Year
            <input type="number" min={thisYear} max="2100" inputMode="numeric" placeholder={"e.g. " + suggestedYear()} aria-label="Year" value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && submit()} />
          </label>
          <p className="wel-msg" role="status">{yearOk ? msg : "Choose a year from " + thisYear + " to 2100."}</p>
          <button disabled={!form.name.trim() || !yearOk || busy} onClick={submit}>{busy ? "Please wait" : "Continue"}</button>
        </div>
      ) : (
        <div className="wel-box" key="cheer">
          <div className="wel-star">🎉</div>
          <h1>{form.name}, {form.year} is your year!</h1>
          {["Small steps every week add up.", "You are more capable than you think.", "Progress matters more than perfection."].map((line, i) => <p className="wel-line" key={line} style={{ animationDelay: 0.4 + i * 0.5 + "s" }}>{line}</p>)}
          <button onClick={() => setStep("done")}>Start my plan</button>
        </div>
      )}
    </div>
  );
}

export default function Auth() {
  // undefined while checking for a session, null when logged out.
  const [account, setAccount] = React.useState();
  const [ui, setUi] = React.useState({ register: false, show: false, msg: "" });
  const [busy, setBusy] = React.useState(false);
  const switchTimer = React.useRef(null);
  React.useEffect(() => () => clearTimeout(switchTimer.current), []);
  const toggleMode = () => {
    if (busy) return;
    setBusy(true);
    setUi((u) => ({ register: !u.register, show: false, msg: "" }));
    clearTimeout(switchTimer.current);
    switchTimer.current = setTimeout(() => setBusy(false), 350);
  };
  const say = (msg) => setUi((u) => ({ ...u, msg }));
  const enter = (me) => setAccount({ user: me.email, name: me.name, year: me.year });
  React.useEffect(() => {
    api("/auth/me").then(enter, (error) => { setAccount(null); if (error.status !== 401) say(error.message); });
  }, []);
  if (account === undefined) return <div className="loader" role="status" aria-label="Loading" />;
  if (account) {
    return <Welcome key={account.user} account={account} onLogout={() => { setUi({ register: false, show: false, msg: "" }); setAccount(null); window.scrollTo(0, 0); }} />;
  }
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const { email, password } = Object.fromEntries(new FormData(e.target));
    const name = String(email || "").trim().toLowerCase();
    if (!name || !password) return say("Enter your " + (ui.register ? "email" : "email or username") + " and password.");
    if (ui.register && !/^\S+@\S+\.\S+$/.test(name)) return say("Enter a valid email.");
    if (ui.register && password.length < 8) return say("Use at least 8 characters for the password.");
    setBusy(true);
    try {
      const me = await api(ui.register ? "/auth/register" : "/auth/login", "POST", { email: name, password });
      say("");
      enter(me);
    } catch (error) {
      const browserOnly = !ui.register && error.status === 401 && read("planner2027-users", {})[name];
      say(browserOnly ? "If you made this account before accounts moved online, create it again with the same email. Your tasks in this browser will be kept." : error.message);
    } finally { setBusy(false); }
  };
  const svg = (d) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
  const EYE = "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z";
  const isLogin = !ui.register;
  return (
    <div className="au">
      {busy && <div className="veil"><div className="loader" role="status" aria-label="Loading" /></div>}
      <section className="au-top">
        <div className="au-logo">{svg("M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4")}</div>
        <p className="au-kicker">Year planner</p>
        <h1>{isLogin ? "Welcome back" : "Get started"}</h1>
        <p>{isLogin ? "Log in and pick up the year you are building." : "Create an account, then choose your name and year."}</p>
        <ul className="au-copy">
          <li><b>One year, week by week</b> Plan months, weeks, and days without losing the big picture.</li>
          <li><b>Habits and goals together</b> Job, health, money, travel — all in the same place.</li>
          <li><b>Works on your phone</b> Check a day on the go, then plan the week on a larger screen.</li>
        </ul>
      </section>
      <section className="au-panel">
        <h2 className="au-panel-title">{isLogin ? "Log in" : "Create account"}</h2>
        <form onSubmit={submit}>
          <div className="au-field">
            {svg("M4 6h16v12H4zM4 7l8 6 8-6")}
            <input name="email" placeholder={isLogin ? "Email or username" : "Email"} aria-label={isLogin ? "Email or username" : "Email"} autoComplete="username" autoCapitalize="none" />
          </div>
          <div className="au-field">
            {svg("M6 11h12v9H6zM8 11V8a4 4 0 018 0v3")}
            <input name="password" type={ui.show ? "text" : "password"} placeholder="Password" aria-label="Password" autoComplete={isLogin ? "current-password" : "new-password"} />
            <button type="button" aria-label={ui.show ? "Hide password" : "Show password"} aria-pressed={ui.show} onClick={() => setUi((u) => ({ ...u, show: !u.show }))}>{svg(ui.show ? EYE + "M4 4l16 16" : EYE)}</button>
          </div>
          <p className="au-msg" role="status">{ui.msg}</p>
          <button className="au-go" type="submit" disabled={busy}>{busy ? "Please wait" : isLogin ? "Log in" : "Create account"}</button>
        </form>
        <p className="au-foot">{isLogin ? "New here?" : "Have an account?"} <button type="button" disabled={busy} onClick={toggleMode}>{isLogin ? "Create account" : "Log in"}</button></p>
        <p className="au-credit">Designed &amp; Developed by<b>Nagabhushan Adiga</b></p>
      </section>
    </div>
  );
}
