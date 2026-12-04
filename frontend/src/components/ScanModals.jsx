import { useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { fmtBytes } from "../format.js";
import { Icon, Modal } from "./common.jsx";

export function ScanPathModal({ onClose, onJob }) {
  const [path, setPath] = useState("");
  const [recursive, setRecursive] = useState(true);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e?.preventDefault();
    setBusy(true); setErr("");
    try {
      const { job_id } = await api.scanPath(path, recursive);
      onJob(job_id); onClose();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <Modal title="Scan path" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!path.trim() || busy} onClick={submit}>{busy ? "Starting…" : "Scan"}</button></>}>
      <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
        <label className="field">File or folder path
          <input className="input mono" autoFocus value={path} onChange={(e) => setPath(e.target.value)}
            placeholder="C:\Users\you\Documents\data   or   /home/you/data/sales.csv" />
        </label>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" checked={recursive} onChange={(e) => setRecursive(e.target.checked)} /> Include sub-folders
        </label>
        <div className="hint">
          Supported: .csv .tsv .txt .json .jsonl .parquet .xlsx .xls — the format is detected automatically and every sheet of an
          Excel workbook becomes its own dataset. Rows are counted exactly and statistics cover the whole file.
          The path is read by the backend, so it must exist on the machine running the API.
        </div>
        {err && <div className="err">{err}</div>}
      </form>
    </Modal>
  );
}

export function UploadModal({ onClose, onJob }) {
  const [files, setFiles] = useState([]);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef();
  const add = (list) => setFiles((f) => [...f, ...Array.from(list)]);
  const submit = async () => {
    setBusy(true); setErr("");
    try { const { job_id } = await api.upload(files); onJob(job_id); onClose(); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <Modal title="Upload files" onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!files.length || busy} onClick={submit}>{busy ? "Uploading…" : `Upload & scan ${files.length || ""}`}</button></>}>
      <div className={`drop ${over ? "over" : ""}`} onClick={() => input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
        <Icon name="upload" size={26} />
        <div style={{ marginTop: 6, fontWeight: 600 }}>Drop files here or click to browse</div>
        <div className="hint">csv, tsv, txt, json, jsonl, parquet, xlsx, xls</div>
        <input ref={input} type="file" multiple hidden accept=".csv,.tsv,.txt,.json,.jsonl,.ndjson,.parquet,.xlsx,.xls"
          onChange={(e) => add(e.target.files)} />
      </div>
      {files.length > 0 && (
        <div className="status-box">
          {files.map((f, i) => <div key={i} style={{ display: "flex", justifyContent: "space-between" }}><span>{f.name}</span><span className="muted">{fmtBytes(f.size)}</span></div>)}
        </div>
      )}
      {err && <div className="err">{err}</div>}
    </Modal>
  );
}

export function WarehouseModal({ onClose, onJob, jobsVersion }) {
  const [conns, setConns] = useState(null);
  const [tab, setTab] = useState("demo_warehouse");
  const [form, setForm] = useState({ database: "", schema: "", table: "" });
  const [scale, setScale] = useState(0.1);
  const [err, setErr] = useState("");
  const [test, setTest] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.connectors().then((c) => {
      setConns(c);
      const demo = c.find((x) => x.id === "demo_warehouse");
      if (demo?.default_scale) setScale(demo.default_scale);
      if (c.find((x) => x.id === "snowflake")?.configured && !conns) setTab("snowflake");
    }).catch((e) => setErr(e.message));
  }, [jobsVersion]); // eslint-disable-line

  const conn = conns?.find((c) => c.id === tab);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const scan = async () => {
    setBusy(true); setErr("");
    try {
      const { job_id } = await api.scanWarehouse({ connector: tab, ...form });
      onJob(job_id); onClose();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const generate = async () => {
    setErr("");
    try { const { job_id } = await api.generateDemo(Number(scale)); onJob(job_id); }
    catch (e) { setErr(e.message); }
  };
  const runTest = async () => { setTest({ loading: true }); setTest(await api.testConnector(tab)); };

  return (
    <Modal title="Scan cloud / warehouse tables" onClose={onClose} wide={false}
      footer={<><button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn primary" disabled={!conn?.ready || busy} onClick={scan}>{busy ? "Starting…" : "Scan tables"}</button></>}>
      <div className="seg">
        <button className={tab === "demo_warehouse" ? "on" : ""} onClick={() => { setTab("demo_warehouse"); setTest(null); }}>
          Free demo warehouse
        </button>
        <button className={tab === "snowflake" ? "on" : ""} onClick={() => { setTab("snowflake"); setTest(null); }}>
          Snowflake
        </button>
      </div>

      {!conns && <div className="muted">Loading connectors…</div>}

      {conn && tab === "demo_warehouse" && (
        <div className="status-box">
          <div><span className="dot" style={{ background: conn.ready ? "#0a7a2a" : "#a15c00" }} />
            <b>{conn.ready ? `${conn.database} · ${conn.table_count} tables · ${fmtBytes(conn.size_bytes)}` : "No demo data yet"}</b></div>
          <div className="hint">
            A local DuckDB database that acts like Snowflake: TPC-H benchmark tables (same names as Snowflake's
            SNOWFLAKE_SAMPLE_DATA.TPCH_SF1) plus RETAIL, HR and WEB_ANALYTICS schemas with realistic PII. Free and offline.
          </div>
          {conn.ready && <div className="hint">Schemas: {conn.schemas.map((s) => `${s.name} (${s.tables})`).join(", ")}</div>}
          <div style={{ display: "flex", gap: 8, alignItems: "end", marginTop: 4 }}>
            <label className="field" style={{ width: 170 }}>TPC-H scale factor
              <select className="select" value={scale} onChange={(e) => setScale(e.target.value)}>
                <option value={0.01}>0.01 · 60k line items</option>
                <option value={0.1}>0.1 · 600k line items</option>
                <option value={0.5}>0.5 · 3M line items</option>
                <option value={1}>1 · 6M line items (like SF1)</option>
              </select>
            </label>
            <button className="btn" onClick={generate}>{conn.ready ? "Regenerate data" : "Generate data"}</button>
          </div>
        </div>
      )}

      {conn && tab === "snowflake" && (
        conn.configured ? (
          <div className="status-box">
            <div><span className="dot" style={{ background: "#0a7a2a" }} /><b>Configured from backend/.env</b></div>
            <div className="hint mono">account {conn.account} · user {conn.user} · warehouse {conn.warehouse || "—"} · role {conn.role || "default"}</div>
            <div><button className="btn small" onClick={runTest}>Test connection</button>
              {test?.loading && <span className="hint" style={{ marginLeft: 8 }}>connecting…</span>}
              {test && !test.loading && (test.ok
                ? <span className="hint" style={{ marginLeft: 8, color: "var(--good)" }}>✓ Connected · {test.table_count} tables in {test.schemas.length} schemas</span>
                : <div className="err" style={{ marginTop: 8 }}>{test.error}</div>)}
            </div>
          </div>
        ) : (
          <div className="status-box">
            <div><span className="dot" style={{ background: "#a15c00" }} /><b>Snowflake is not configured</b></div>
            <div className="hint">
              Create a free 30-day trial at signup.snowflake.com (it includes SNOWFLAKE_SAMPLE_DATA), then set
              <span className="mono"> SNOWFLAKE_ACCOUNT, SNOWFLAKE_USER, SNOWFLAKE_PASSWORD, SNOWFLAKE_WAREHOUSE</span> in
              <span className="mono"> backend/.env</span> and restart the API. Until then, use the free demo warehouse tab.
            </div>
          </div>
        )
      )}

      {conn?.ready && (
        <>
          <div className="grid2">
            <label className="field">Database
              <input className="input mono" value={form.database} onChange={set("database")} placeholder={conn.database || "default"} />
            </label>
            <label className="field">Schema
              <input className="input mono" value={form.schema} onChange={set("schema")} placeholder="all schemas" />
            </label>
            <label className="field">Table
              <input className="input mono" value={form.table} onChange={set("table")} placeholder="all tables" />
            </label>
          </div>
          <div className="hint">Leave fields blank to scan every table. Row counts come from metadata; tables larger than the
            sample limit are profiled on a random sample so scans stay fast and cheap.</div>
        </>
      )}
      {err && <div className="err">{err}</div>}
    </Modal>
  );
}
