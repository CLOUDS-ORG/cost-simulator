"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "../lib/supabase";
import { canOpen } from "./sections";
import { baliDate, longDate } from "./lib";

// Task board: To do / Doing / Done. Everyone sees the tasks given to them; people with the Dashboard permission
// see everyone's tasks and give tasks to anyone. The database enforces the same rules (supabase/tasks.sql).
const COLUMNS = [
  { key: "todo", title: "To do" },
  { key: "doing", title: "Doing" },
  { key: "done", title: "Done" },
];
const STEP = { todo: [null, "doing"], doing: ["todo", "done"], done: ["doing", null] };
const input = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";

export default function TaskBoard({ profile, scope = "team" }) {
  // "team" (Dashboard): everyone's tasks for managers. "mine" (welcome page): only the tasks given to this person.
  const manager = canOpen(profile, "dashboard");
  const showTeam = scope === "team" && manager;
  const [tasks, setTasks] = useState(null);
  const [team, setTeam] = useState([]);
  const [who, setWho] = useState("all");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(() => ({ title: "", notes: "", assignee_id: profile.id, due_date: baliDate(0) }));
  const [busy, setBusy] = useState(false);
  const today = baliDate(0);

  const fetchTasks = useCallback(async () => {
    let q = supabase.from("tasks").select("*").order("due_date", { ascending: true, nullsFirst: false }).order("created_at");
    if (!showTeam) q = q.eq("assignee_id", profile.id);
    const r = await q;
    if (r.error) return { error: `Could not load tasks: ${r.error.message}. Has supabase/tasks.sql been run?` };
    return { list: r.data || [] };
  }, [showTeam, profile.id]);

  const apply = (r) => {
    if (r.error) setError(r.error);
    else { setError(""); setTasks(r.list); }
  };
  const reload = async () => apply(await fetchTasks());

  useEffect(() => {
    let stale = false;
    fetchTasks().then((r) => { if (!stale) apply(r); });
    if (showTeam) supabase.rpc("task_team").then((r) => { if (!stale && !r.error) setTeam(r.data || []); });
    return () => { stale = true; };
  }, [fetchTasks, showTeam]);

  const visible = useMemo(
    () => (tasks || []).filter((t) => who === "all" || t.assignee_id === who),
    [tasks, who],
  );

  const add = async (e) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    setBusy(true);
    const r = await supabase.from("tasks").insert({
      title: draft.title.trim(),
      notes: draft.notes.trim(),
      assignee_id: manager ? draft.assignee_id : profile.id,
      due_date: draft.due_date || null,
    });
    setBusy(false);
    if (r.error) return setError(`Could not add the task: ${r.error.message}`);
    setDraft((d) => ({ ...d, title: "", notes: "" }));
    setAdding(false);
    reload();
  };

  const move = async (t, status) => {
    setTasks((list) => list.map((x) => (x.id === t.id ? { ...x, status } : x)));
    const r = await supabase.from("tasks").update({ status }).eq("id", t.id);
    if (r.error) setError(`Could not move the task: ${r.error.message}`);
    reload();
  };

  const remove = async (t) => {
    if (!window.confirm(`Delete the task "${t.title}"?`)) return;
    const r = await supabase.from("tasks").delete().eq("id", t.id);
    if (r.error) setError(`Could not delete the task: ${r.error.message}`);
    reload();
  };

  const canDelete = (t) => manager || (t.assignee_id === profile.id && t.created_by === profile.id);
  const openCount = (tasks || []).filter((t) => t.status !== "done" && (who === "all" || t.assignee_id === who)).length;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
          {showTeam ? "Task board" : "My tasks"}
          {tasks && <span className="ml-2 normal-case text-slate-400">· {openCount} open</span>}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {showTeam && (
            <select value={who} onChange={(e) => setWho(e.target.value)} className={input} aria-label="Show tasks of">
              <option value="all">Everyone</option>
              {team.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          )}
          <button type="button" onClick={() => setAdding((a) => !a)} className="flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white">
            <Plus size={16} /> {adding ? "Close" : "New task"}
          </button>
        </div>
      </div>

      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {adding && (
        <form onSubmit={add} className="mb-4 grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
          <input required maxLength={200} placeholder="What needs to be done?" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={`${input} sm:col-span-2`} />
          {manager ? (
            <label className="text-xs font-semibold text-slate-600">Give to
              <select value={draft.assignee_id} onChange={(e) => setDraft({ ...draft, assignee_id: e.target.value })} className={`${input} mt-1 w-full`}>
                {!team.some((p) => p.id === profile.id) && <option value={profile.id}>{profile.name} (me)</option>}
                {team.map((p) => <option key={p.id} value={p.id}>{p.id === profile.id ? `${p.name} (me)` : `${p.name} · ${p.role}`}</option>)}
              </select>
            </label>
          ) : (
            <p className="self-end text-xs text-slate-500">This task is for you.</p>
          )}
          <label className="text-xs font-semibold text-slate-600">Due
            <input type="date" value={draft.due_date} onChange={(e) => setDraft({ ...draft, due_date: e.target.value })} className={`${input} mt-1 w-full`} />
          </label>
          <textarea maxLength={2000} rows={2} placeholder="Notes (optional)" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} className={`${input} sm:col-span-2`} />
          <div className="sm:col-span-2">
            <button type="submit" disabled={busy} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Add task</button>
          </div>
        </form>
      )}

      {tasks === null && !error && <p className="text-sm text-slate-500">Loading tasks…</p>}

      {tasks !== null && (
        <div className="grid gap-3 md:grid-cols-3">
          {COLUMNS.map((col) => {
            const items = visible.filter((t) => t.status === col.key);
            return (
              <div key={col.key} className="rounded-lg bg-slate-50 p-2">
                <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wide text-slate-500">{col.title} ({items.length})</p>
                {items.length === 0 && <p className="px-1 pb-1 text-xs text-slate-400">Nothing here.</p>}
                <ul className="space-y-2">
                  {items.map((t) => {
                    const late = t.status !== "done" && t.due_date && t.due_date < today;
                    const [back, next] = STEP[t.status];
                    return (
                      <li key={t.id} className="rounded-lg border border-slate-200 bg-white p-2 text-sm shadow-sm">
                        <p className={`font-semibold ${t.status === "done" ? "text-slate-400 line-through" : "text-slate-900"}`}>{t.title}</p>
                        {t.notes && <p className="mt-0.5 whitespace-pre-wrap text-xs text-slate-600">{t.notes}</p>}
                        <p className="mt-1 text-xs text-slate-500">
                          {showTeam && <span className="font-semibold text-teal-700">{t.assignee_name || "?"}</span>}
                          {showTeam && t.due_date && " · "}
                          {t.due_date && (
                            <span className={late ? "font-semibold text-red-700" : ""}>
                              {t.due_date === today ? "Due today" : `Due ${longDate(t.due_date).replace(/^\w+, /, "")}`}{late ? " (late)" : ""}
                            </span>
                          )}
                          {t.created_by !== t.assignee_id && t.created_by_name && <span className="block text-slate-400">from {t.created_by_name}</span>}
                        </p>
                        <div className="mt-2 flex items-center gap-1">
                          {back && (
                            <button type="button" onClick={() => move(t, back)} className="flex items-center rounded border border-slate-300 px-2 py-1 text-xs text-slate-700" title={`Back to ${COLUMNS.find((c) => c.key === back).title}`}>
                              <ChevronLeft size={14} />
                            </button>
                          )}
                          {next && (
                            <button type="button" onClick={() => move(t, next)} className="flex items-center gap-1 rounded bg-teal-700 px-2 py-1 text-xs font-semibold text-white">
                              {next === "doing" ? "Start" : "Done"} <ChevronRight size={14} />
                            </button>
                          )}
                          {canDelete(t) && (
                            <button type="button" onClick={() => remove(t)} className="ml-auto rounded p-1 text-slate-400 hover:text-red-700" aria-label="Delete task">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
