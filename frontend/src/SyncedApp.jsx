import React from "react";
import App, { setKey } from "./App.jsx";
import { api } from "./api.js";

const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const drop = (k) => { try { localStorage.removeItem(k); } catch {} };

// Loads the plan from the account, then saves every change back to it.
export default function SyncedApp({ user, name, year, onLogout }) {
  const key = "planner:" + user + ":" + year;
  const [state, setState] = React.useState("loading");
  const [problem, setProblem] = React.useState("");
  const latest = React.useRef(null);
  const timer = React.useRef(null);
  const sending = React.useRef(null);

  const fetchPlan = async () => {
    setState("loading");
    try {
      const { tasks, trips, leaves } = await api("/planner/" + year);
      // Changes that never reached the server are newer than what it has.
      const unsent = get(key + "-dirty") && get(key);
      if (tasks && !unsent) {
        set(key, JSON.stringify(tasks));
        set(key + "-extras", JSON.stringify({ trips: trips || [], leaves: leaves || [] }));
        set(key + "-trips", "1");
      }
      setKey(key);
      setState("ready");
    } catch (error) {
      if (error.status === 401) return onLogout();
      setState(error.message);
    }
  };
  React.useEffect(() => {
    fetchPlan();
    return () => clearTimeout(timer.current);
  }, []);

  const send = async () => {
    while (latest.current) {
      const snapshot = latest.current;
      try {
        await api("/planner/" + year, "PUT", snapshot);
      } catch (error) {
        setProblem(error.status === 401 ? "You've been logged out. Log in again to save your changes." : "Your latest changes aren't saved to your account yet. Trying again.");
        if (error.status !== 401) timer.current = setTimeout(push, 5000);
        return false;
      }
      if (latest.current === snapshot) latest.current = null;
    }
    drop(key + "-dirty");
    setProblem("");
    return true;
  };
  // One save at a time, so an older save can't land after a newer one.
  const push = () => {
    clearTimeout(timer.current);
    sending.current ??= send().finally(() => { sending.current = null; });
    return sending.current;
  };
  const save = (tasks, trips, leaves) => {
    latest.current = { tasks, trips, leaves };
    set(key + "-dirty", "1");
    clearTimeout(timer.current);
    timer.current = setTimeout(push, 800);
  };
  const logout = async () => {
    const saved = await push();
    try {
      await api("/auth/logout", "POST");
    } catch (error) {
      return window.alert(error.message);
    }
    clearTimeout(timer.current);
    // Unsaved changes stay in this browser and are sent after the next login.
    if (saved) [key, key + "-trips", key + "-extras"].forEach(drop);
    onLogout();
  };

  if (state === "loading") return <div className="loader" role="status" aria-label="Loading your planner" />;
  if (state !== "ready") return <main className="sync-error"><p role="alert">{state}</p><button onClick={fetchPlan}>Try again</button></main>;
  return (<>
    <App name={name} year={year} onSave={save} onLogout={logout} />
    {problem && <p className="sync-note" role="status">{problem}</p>}
  </>);
}
