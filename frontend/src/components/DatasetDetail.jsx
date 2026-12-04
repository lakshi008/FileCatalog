import { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { fmtBytes, fmtInt, fmtMs, fmtNum, fmtPct, SOURCE_LABEL, timeAgo, typeColor } from "../format.js";
import { FormatBadge, Icon } from "./common.jsx";

export default function DatasetDetail({ id, onChanged, onDeleted, onJob }) {
  const [ds, setDs] = useState(null);
  const [err, setErr] = useState("");
  const [colFilter, setColFilter] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const [desc, setDesc] = useState("");
  const [editingDesc, setEditingDesc] = useState(false);

  const load = () =>
    api.dataset(id).then((d) => { setDs(d); setDesc(d.description || ""); setErr(""); }).catch((e) => setErr(e.message));

  useEffect(() => { setDs(null); setColFilter(""); setEditingDesc(false); load(); }, [id]); // eslint-disable-line

  // refresh when a job finishes (parent bumps onChanged identity via key) – handled by key prop
  const cols = useMemo(() => {
    if (!ds) return [];
    const q = colFilter.trim().toLowerCase();
    return q
      ? ds.columns.filter((c) => [c.name, c.data_type, c.semantic_type || ""].some((x) => x.toLowerCase().includes(q)))
      : ds.columns;
  }, [ds, colFilter]);

  if (err) return <div className="panel detail"><div className="err">{err}</div></div>;
  if (!ds) return <div className="panel detail muted">Loading…</div>;

  const update = (d) => { setDs(d); onChanged?.(); };
  const addTag = async (e) => {
    e.preventDefault();
    if (!tagDraft.trim()) return;
    update(await api.addTag(ds.id, tagDraft));
    setTagDraft("");
  };
  const saveDesc = async () => { update(await api.updateDataset(ds.id, { description: desc })); setEditingDesc(false); };
  const rescan = async () => { const { job_id } = await api.rescan(ds.id); onJob(job_id); };
  const remove = async () => {
    if (!window.confirm(`Remove "${ds.name}" from the catalog? (The source data is not touched.)`)) return;
    await api.deleteDataset(ds.id);
    onDeleted();
  };

  const types = Object.entries(ds.type_counts);
  const sampled = ds.profiled_rows < ds.row_count;
  const nullCols = ds.columns.filter((c) => c.null_count > 0).length;

  return (
    <div className="panel detail">
      <div className="detail-head">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}>
            <FormatBadge ds={ds} />
            <span className="hint">{SOURCE_LABEL[ds.source_type] || ds.source_type}</span>
            {ds.pii_columns > 0 && (
              <span className="chip pii"><Icon name="lock" size={12} /> {ds.pii_columns} PII column{ds.pii_columns > 1 ? "s" : ""}</span>
            )}
          </div>
          <h2>{ds.name}</h2>
          <div className="loc mono">{ds.location}</div>
        </div>
        <div className="actions">
          <button className="btn small" onClick={rescan} title="Re-extract metadata (keeps your tags and description)">
            <Icon name="refresh" size={14} /> Rescan
          </button>
          <a className="btn small" href={`/api/datasets/${ds.id}/export?format=md`} title="Data dictionary (Markdown)">
            <Icon name="download" size={14} /> .md
          </a>
          <a className="btn small" href={`/api/datasets/${ds.id}/export?format=json`} title="Full metadata (JSON)">
            <Icon name="download" size={14} /> .json
          </a>
          <button className="btn small danger" onClick={remove} title="Remove from catalog"><Icon name="trash" size={14} /></button>
        </div>
      </div>

      <div className="stats-strip">
        <div><div className="k">Rows</div><div className="v" title={fmtInt(ds.row_count)}>{fmtInt(ds.row_count)}</div></div>
        <div><div className="k">Columns</div><div className="v">{ds.column_count}</div></div>
        <div><div className="k">Size</div><div className="v">{fmtBytes(ds.size_bytes)}</div></div>
        <div>
          <div className="k">Completeness</div>
          <div className="v" style={{ color: ds.completeness < 0.9 ? "var(--warn)" : undefined }}>{fmtPct(ds.completeness)}</div>
        </div>
        <div><div className="k">Last scanned</div><div className="v" title={ds.last_scanned_at}>{timeAgo(ds.last_scanned_at)}</div></div>
        <div><div className="k">Scan time · scans</div><div className="v">{fmtMs(ds.scan_duration_ms)} · {ds.scan_count}</div></div>
      </div>

      {sampled && (
        <div className="note">
          Row count is exact ({fmtInt(ds.row_count)}). Column statistics come from a random sample of {fmtInt(ds.profiled_rows)} rows.
        </div>
      )}

      <div>
        <p className="section-title">Data type distribution</p>
        <div className="typebar" role="img" aria-label={types.map(([t, n]) => `${n} ${t}`).join(", ")}>
          {types.map(([t, n]) => (
            <div key={t} title={`${t}: ${n}`} style={{ flex: n, background: typeColor(t) }} />
          ))}
        </div>
        <div className="legend">
          {types.map(([t, n]) => (
            <span key={t}><i style={{ background: typeColor(t) }} />{n} {t}</span>
          ))}
          <span>· {nullCols} column{nullCols === 1 ? "" : "s"} with nulls</span>
        </div>
      </div>

      <div>
        <p className="section-title">Tags</p>
        <div className="tags-row">
          {ds.tags.map((t) => (
            <span key={t.name} className={`chip ${t.source === "user" ? "user" : ""} ${t.name === "pii" ? "pii" : ""}`}
              title={t.source === "user" ? "Your tag (kept on rescan)" : "Auto tag (regenerated on rescan)"}>
              {t.name}
              {t.source === "user" ? (
                <button onClick={async () => update(await api.removeTag(ds.id, t.name))} aria-label={`Remove ${t.name}`}>×</button>
              ) : null}
            </span>
          ))}
          <form onSubmit={addTag}>
            <input className="tag-input" placeholder="+ add tag" value={tagDraft} onChange={(e) => setTagDraft(e.target.value)} />
          </form>
        </div>
      </div>

      <div>
        <p className="section-title">Description</p>
        {editingDesc ? (
          <div style={{ display: "grid", gap: 8 }}>
            <textarea className="input" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} autoFocus
              placeholder="What is this dataset, who owns it, how is it used?" />
            <div style={{ display: "flex", gap: 6 }}>
              <button className="btn small primary" onClick={saveDesc}>Save</button>
              <button className="btn small" onClick={() => { setDesc(ds.description || ""); setEditingDesc(false); }}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className={ds.description ? "" : "muted"} style={{ cursor: "pointer" }} onClick={() => setEditingDesc(true)}>
            {ds.description || "Add a description…"}
          </div>
        )}
      </div>

      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <p className="section-title" style={{ margin: 0 }}>Schema · {ds.column_count} columns</p>
          <input className="input" style={{ maxWidth: 240, marginLeft: "auto", padding: "5px 9px" }} placeholder="Filter columns…"
            value={colFilter} onChange={(e) => setColFilter(e.target.value)} />
        </div>
        <div className="table-wrap" style={{ maxHeight: 620 }}>
          <table className="grid">
            <thead>
              <tr>
                <th className="num">#</th><th>Column</th><th>Type</th><th>Meaning</th>
                <th className="num">Nulls</th><th className="num">Unique</th><th>Stats</th><th>Sample values</th>
              </tr>
            </thead>
            <tbody>
              {cols.map((c) => (
                <tr key={c.id}>
                  <td className="num muted">{c.position}</td>
                  <td>
                    <span className="colname">{c.name}</span>
                    {c.is_pii && <span title="Personal data" style={{ color: "var(--bad)", marginLeft: 5 }}><Icon name="lock" size={12} /></span>}
                  </td>
                  <td title={c.native_type}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <i style={{ width: 8, height: 8, borderRadius: 2, background: typeColor(c.data_type), display: "inline-block" }} />
                      {c.data_type}
                    </span>
                  </td>
                  <td>{c.semantic_type ? <span className={`sem ${c.is_pii ? "pii" : ""}`}>{c.semantic_type.replace(/_/g, " ")}</span> : <span className="muted">—</span>}</td>
                  <td className="num">
                    {fmtInt(c.null_count)}
                    <div className="statline">{fmtPct(c.null_pct)}</div>
                    {c.null_count > 0 && <div className="nullbar"><div style={{ width: `${Math.max(4, c.null_pct * 100)}%` }} /></div>}
                  </td>
                  <td className="num">
                    {fmtInt(c.unique_count)}
                    <div className="statline">{fmtPct(c.unique_pct, 0)}</div>
                  </td>
                  <td>
                    {c.min_value !== null && <div className="statline">min {c.min_value} · max {c.max_value}</div>}
                    {c.mean !== null && <div className="statline">mean {fmtNum(c.mean)} · σ {fmtNum(c.std_dev)}</div>}
                    {c.avg_length !== null && c.min_value === null && <div className="statline">avg length {fmtNum(c.avg_length)}</div>}
                  </td>
                  <td>
                    <div className="samples">
                      {c.sample_values.length ? c.sample_values.map((v, i) => <span key={i} title={v}>{v}</span>) : <span className="muted">all null</span>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
