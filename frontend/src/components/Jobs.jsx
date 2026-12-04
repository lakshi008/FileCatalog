import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { timeAgo } from "../format.js";

const KIND = {
  path: "Scan path", upload: "Upload", demo_warehouse: "Demo warehouse", snowflake: "Snowflake",
  rescan: "Rescan", generate_demo: "Generate demo data",
};

/** Floating progress cards for running jobs. Calls onFinished() when any job completes. */
export function JobTray({ jobIds, onFinished, onDismiss }) {
  const [jobs, setJobs] = useState({});
  const seenDone = useRef(new Set());

  useEffect(() => {
    if (!jobIds.length) return;
    let stop = false;
    const tick = async () => {
      const res = await Promise.all(jobIds.map((id) => api.job(id).catch(() => null)));
      if (stop) return;
      const next = {};
      res.forEach((j) => { if (j) next[j.id] = j; });
      setJobs(next);
      res.forEach((j) => {
        if (j && (j.status === "done" || j.status === "failed") && !seenDone.current.has(j.id)) {
          seenDone.current.add(j.id);
          onFinished(j);
          setTimeout(() => onDismiss(j.id), j.status === "failed" || j.failed ? 12000 : 5000);
        }
      });
    };
    tick();
    const t = setInterval(tick, 700);
    return () => { stop = true; clearInterval(t); };
  }, [jobIds.join(",")]); // eslint-disable-line

  if (!jobIds.length) return null;
  return (
    <div className="tray">
      {jobIds.map((id) => {
        const j = jobs[id];
        if (!j) return null;
        const pct = j.total ? Math.round((j.processed / j.total) * 100) : j.status === "done" ? 100 : 5;
        return (
          <div key={id} className="job-card">
            <div className="row">
              <span className={`status ${j.status}`}>{j.status}</span>
              <b title={j.target}>{KIND[j.kind] || j.kind}: {j.target}</b>
              <button className="btn ghost small" onClick={() => onDismiss(id)} aria-label="Dismiss">×</button>
            </div>
            <div className="progress"><div style={{ width: `${pct}%` }} /></div>
            <div className="cur">
              {j.status === "running" || j.status === "queued"
                ? `${j.processed}/${j.total || "?"} · ${j.current_item || "starting…"}`
                : j.message}
            </div>
            {j.errors?.length > 0 && <div className="cur" style={{ color: "var(--bad)" }}>{j.errors.length} error(s) – see Scan history</div>}
          </div>
        );
      })}
    </div>
  );
}

export function History({ refreshKey }) {
  const [jobs, setJobs] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => { api.jobs().then(setJobs); }, [refreshKey]);
  if (!jobs) return <div className="muted">Loading…</div>;
  if (!jobs.length) return <div className="panel empty"><h3>No scans yet</h3></div>;
  return (
    <div className="panel">
      <div className="table-wrap" style={{ border: 0 }}>
        <table className="grid">
          <thead>
            <tr><th>Status</th><th>Type</th><th>Target</th><th className="num">Items</th><th className="num">OK</th>
              <th className="num">Failed</th><th>Result</th><th>Started</th><th className="num">Duration</th></tr>
          </thead>
          <tbody>
            {jobs.map((j) => {
              const dur = j.finished_at ? (new Date(j.finished_at) - new Date(j.started_at)) / 1000 : null;
              return [
                <tr key={j.id} onClick={() => setOpen(open === j.id ? null : j.id)} style={{ cursor: j.errors.length ? "pointer" : "default" }}>
                  <td><span className={`status ${j.status}`}>{j.status}</span></td>
                  <td>{KIND[j.kind] || j.kind}</td>
                  <td className="mono" style={{ maxWidth: 360, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={j.target}>{j.target}</td>
                  <td className="num">{j.total}</td>
                  <td className="num">{j.succeeded}</td>
                  <td className="num" style={{ color: j.failed ? "var(--bad)" : undefined }}>{j.failed}</td>
                  <td>{j.message}{j.errors.length ? " ▸" : ""}</td>
                  <td title={j.started_at}>{timeAgo(j.started_at)}</td>
                  <td className="num">{dur === null ? "—" : `${dur.toFixed(1)} s`}</td>
                </tr>,
                open === j.id && j.errors.length ? (
                  <tr key={j.id + "e"}><td colSpan={9}>
                    {j.errors.map((e, i) => <div key={i} className="err" style={{ marginBottom: 4 }}><b className="mono">{e.item}</b><br />{e.error}</div>)}
                  </td></tr>
                ) : null,
              ];
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
