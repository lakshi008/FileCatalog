import { useEffect, useState } from "react";
import { api } from "../api.js";
import { fmtBytes, fmtCompact } from "../format.js";
import { FormatBadge, Icon } from "./common.jsx";
import DatasetDetail from "./DatasetDetail.jsx";

export default function CatalogView({ query, selectedId, onSelect, refreshKey, onJob, onOpenScan }) {
  const [items, setItems] = useState(null);
  const [filters, setFilters] = useState({ source: "", format: "", tag: "", pii: false, sort: "name" });
  const [tags, setTags] = useState([]);
  const [err, setErr] = useState("");
  const [bump, setBump] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      api.datasets({ q: query, ...filters })
        .then((d) => { setItems(d); setErr(""); })
        .catch((e) => setErr(e.message));
    }, 180);
    return () => clearTimeout(t);
  }, [query, filters, refreshKey, bump]);

  useEffect(() => { api.tags().then(setTags).catch(() => {}); }, [refreshKey, bump]);

  // auto-select the first result
  useEffect(() => {
    if (items && items.length && !items.some((d) => d.id === selectedId)) onSelect(items[0].id);
  }, [items]); // eslint-disable-line

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <div className="catalog">
      <div className="panel list-panel">
        <div className="list-filters">
          <select className="select" value={filters.format} onChange={set("format")} aria-label="Format">
            <option value="">All formats</option>
            {["SNOWFLAKE", "WAREHOUSE", "CSV", "TSV", "TXT", "JSON", "PARQUET", "XLSX", "XLS"].map((f) => <option key={f}>{f}</option>)}
          </select>
          <select className="select" value={filters.tag} onChange={set("tag")} aria-label="Tag">
            <option value="">All tags</option>
            {tags.map((t) => <option key={t.name} value={t.name}>{t.name} ({t.count})</option>)}
          </select>
          <select className="select" value={filters.sort} onChange={set("sort")} aria-label="Sort">
            <option value="name">Sort: name</option>
            <option value="rows">Sort: rows</option>
            <option value="size">Sort: size</option>
            <option value="columns">Sort: columns</option>
            <option value="recent">Sort: recently scanned</option>
            <option value="completeness">Sort: least complete</option>
          </select>
          <label className="chip" style={{ cursor: "pointer" }}>
            <input type="checkbox" checked={filters.pii} onChange={set("pii")} style={{ margin: 0 }} /> PII only
          </label>
        </div>
        <div className="list-meta">
          <span>{items ? `${items.length} dataset${items.length === 1 ? "" : "s"}` : "Loading…"}{query && ` matching “${query}”`}</span>
          <a href="/api/export/catalog.csv" title="Download the whole data dictionary as CSV">Export CSV</a>
        </div>
        {err && <div className="err" style={{ margin: 10 }}>{err}</div>}
        <div className="list">
          {items && items.length === 0 && (
            <div className="empty">
              <h3>{query || filters.format || filters.tag || filters.pii ? "No matches" : "Your catalog is empty"}</h3>
              <p>{query ? "Try another column name, type, tag or file name." : "Scan a local folder or the free demo warehouse to get started."}</p>
              {!query && (
                <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
                  <button className="btn" onClick={() => onOpenScan("path")}><Icon name="folder" size={14} /> Scan path</button>
                  <button className="btn primary" onClick={() => onOpenScan("warehouse")}><Icon name="cloud" size={14} /> Scan warehouse</button>
                </div>
              )}
            </div>
          )}
          {items?.map((d) => (
            <div key={d.id} className={`ds-item ${d.id === selectedId ? "active" : ""}`} onClick={() => onSelect(d.id)}>
              <div className="top">
                <FormatBadge ds={d} />
                <span className="name" title={d.name}>{d.name}</span>
                {d.pii_columns > 0 && <span title={`${d.pii_columns} PII columns`} style={{ color: "var(--bad)", marginLeft: "auto" }}><Icon name="lock" size={13} /></span>}
              </div>
              <div className="meta">
                <span>{fmtCompact(d.row_count)} rows</span>
                <span>{d.column_count} cols</span>
                {d.size_bytes != null && <span>{fmtBytes(d.size_bytes)}</span>}
                <span>{(d.completeness * 100).toFixed(0)}% complete</span>
              </div>
              {d.matched_columns.length > 0 && (
                <div className="matched">columns: {d.matched_columns.map((c, i) => <span key={c}>{i ? ", " : ""}<b>{c}</b></span>)}</div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div>
        {selectedId && items?.some((d) => d.id === selectedId) ? (
          <DatasetDetail key={`${selectedId}-${refreshKey}`} id={selectedId} onJob={onJob}
            onChanged={() => setBump((b) => b + 1)}
            onDeleted={() => { onSelect(null); setBump((b) => b + 1); }} />
        ) : (
          items?.length ? <div className="panel empty">Select a dataset</div> : null
        )}
      </div>
    </div>
  );
}
