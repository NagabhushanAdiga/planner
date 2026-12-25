import React from "react";
import { createClient } from "@supabase/supabase-js";
import App from "./App.jsx";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = url && key ? createClient(url, key) : null;
const KEY = "planner2027";

export default function Auth() {
  const [user, setUser] = React.useState();
  const [ui, setUi] = React.useState({ register: false, msg: "" });
  const latest = React.useRef(null);
  const timer = React.useRef(null);

  React.useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange(async (_e, session) => {
      const next = session?.user ?? null;
      if (!next) return setUser(null);
      const { data: row, error } = await supabase.from("planners").select("tasks").eq("user_id", next.id).maybeSingle();
      if (error) {
        setUi((u) => ({ ...u, msg: "Could not load your planner: " + error.message + ". Reload to try again." }));
        return;
      }
      if (row) {
        localStorage.setItem(KEY, JSON.stringify(row.tasks));
        localStorage.setItem(KEY + "-trips", "1");
      }
      setUser(next);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const push = async () => {
    clearTimeout(timer.current);
    if (!latest.current) return true;
    const { error } = await supabase.from("planners").upsert({ user_id: user.id, tasks: latest.current });
    if (error) return false;
    latest.current = null;
    return true;
  };
  const save = (tasks) => {
    latest.current = tasks;
    clearTimeout(timer.current);
    timer.current = setTimeout(push, 800);
  };
  const logout = async () => {
    if (!(await push())) return window.alert("Your latest changes are not saved yet. Check your connection and try again.");
    localStorage.removeItem(KEY);
    localStorage.removeItem(KEY + "-trips");
    await supabase.auth.signOut();
  };
  const submit = async (e) => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.target));
    setUi((u) => ({ ...u, msg: "Please wait" }));
    const args = { email, password };
    const { data, error } = ui.register ? await supabase.auth.signUp(args) : await supabase.auth.signInWithPassword(args);
    if (error) setUi((u) => ({ ...u, msg: error.message }));
    else if (!data.session) setUi((u) => ({ ...u, msg: "Check your email to confirm your account, then log in." }));
    else setUi((u) => ({ ...u, msg: "" }));
  };

  if (!supabase) return <main><p>Add your Supabase keys to the .env file, then restart. See README.md.</p></main>;
  if (user) return <App onSave={save} onLogout={logout} />;
  if (user === undefined) return <main>{ui.msg ? <p>{ui.msg}</p> : <div className="loader" role="status" aria-label="Loading" />}</main>;
  const busy = ui.msg === "Please wait";
  return (
    <main className="auth">
      <h1>{ui.register ? "Create account" : "Log in"}</h1>
      <form onSubmit={submit}>
        <input name="email" type="email" required autoComplete="email" placeholder="Email" aria-label="Email" />
        <input name="password" type="password" required minLength="8" autoComplete={ui.register ? "new-password" : "current-password"} placeholder="Password" aria-label="Password" />
        <button className="new" disabled={busy}>{busy ? "Please wait" : ui.register ? "Register" : "Log in"}</button>
      </form>
      <p role="status">{ui.msg}</p>
      <button onClick={() => setUi({ register: !ui.register, msg: "" })}>
        {ui.register ? "I already have an account" : "Create a new account"}
      </button>
    </main>
  );
}
