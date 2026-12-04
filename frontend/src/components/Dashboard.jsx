import { useEffect, useState } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api.js";
import {
  fmtBytes, fmtCompact, fmtInt, fmtPct, formatColor, PALETTE, SOURCE_LABEL, typeColor,
} from "../format.js";
import { FormatBadge, Modal, SortTable } from "./common.jsx";

const AXIS = { fontSize: 12, fill: "#5c6370" };

function Tip({ active, payload, fmt }) {
  if (!active || !payload?.length) return null;
  const p = payload[0];
  return (
    <div className="tooltip">
      <b>{p.payload.name}</b>
      {fmt ? fmt(p.value) : fmtInt(p.value)}
    </div>
  );
}

function Donut({ data, colorOf, unit }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="donut-wrap">
      <ResponsiveContainer width="100%" height={210}>
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={96} paddingAngle={1.5}
            stroke="#fff" strokeWidth={2} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.name} fill={colorOf(d.name)} />)}
          </Pie>
          <Tooltip content={<Tip fmt={(v) => `${fmtInt(v)} ${unit} · ${fmtPct(v / total, 0)}`} />} />
          <text x="50%" y="47%" textAnchor="middle" style={{ fontSize: 24, fontWeight: 700, fill: "#191919" }}>{fmtInt(total)}</text>
          <text x="50%" y="58%" textAnchor="middle" style={{ fontSize: 12, fill: "#5c6370" }}>{unit}</text>
        </PieChart>
      </ResponsiveContainer>
      <div className="donut-legend">
        {data.map((d) => (
          <div key={d.name}>
            <i style={{ background: colorOf(d.name) }} />
            <span>{d.name}</span>
            <span className="n">{fmtInt(d.value)}</span>
            <span className="p">{fmtPct(d.value / total, 0)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HBar({ data, color = PALETTE[0], colorOf, fmt = fmtCompact, onClick, height }) {
  const h = height || Math.max(120, data.length * 30 + 20);
  return (
    <ResponsiveContainer width="100%" height={h}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 64, top: 4, bottom: 4 }} barCategoryGap={6}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" width={190} tick={AXIS} tickLine={false} axisLine={false}
          tickFormatter={(v) => (v.length > 26 ? v.slice(0, 25) + "…" : v)} />
        <Tooltip cursor={{ fill: "rgba(37,125,224,0.06)" }} content={<Tip fmt={fmt} />} />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false}
          label={({ x, y, width, height, value }) => (
            <text x={x + width + 6} y={y + height / 2} dy={4} fontSize={12} fill="#5c6370">{fmt(value)}</text>
          )}
          onClick={onClick ? (d) => onClick(d.payload || d) : undefined} style={{ cursor: onClick ? "pointer" : "default" }}>
          {data.map((d) => <Cell key={d.name} fill={colorOf ? colorOf(d) : color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function ChartCard({ title, sub, children, onExpand }) {
  return (
    <div className="panel chart-card">
      <div className="head">
        <div>
          <h3>{title}</h3>
          {sub && <div className="sub">{sub}</div>}
        </div>
        {onExpand && <button className="btn small ghost" onClick={onExpand}>View all</button>}
      </div>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------- drill-downs
function DatasetsDrill({ title, initialSort, onOpen, onClose, filter }) {
  const [rows, setRows] = useState(null);
  useEffect(() => { api.datasets({ sort: "name" }).then((d) => setRows(filter ? d.filter(filter) : d)); }, []); // eslint-disable-line
  return (
    <Modal title={title} onClose={onClose} wide>
      {!rows ? "Loading…" : (
        <SortTable rows={rows} initialSort={initialSort} onRowClick={(r) => onOpen(r.id)} maxHeight={560}
          columns={[
            { key: "name", label: "Dataset", render: (r) => <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><FormatBadge ds={r} />{r.name}</span> },
            { key: "source_type", label: "Source", render: (r) => SOURCE_LABEL[r.source_type] },
            { key: "row_count", label: "Rows", num: true, render: (r) => fmtInt(r.row_count) },
            { key: "column_count", label: "Columns", num: true },
            { key: "size_bytes", label: "Size", num: true, render: (r) => fmtBytes(r.size_bytes) },
            { key: "completeness", label: "Complete", num: true, render: (r) => fmtPct(r.completeness) },
            { key: "pii_columns", label: "PII cols", num: true },
          ]} />
      )}
    </Modal>
  );
}

function ColumnsDrill({ title, params, onOpen, onClose }) {
  const [rows, setRows] = useState(null);
  useEffect(() => { api.columns(params).then(setRows); }, []); // eslint-disable-line
  return (
    <Modal title={title} onClose={onClose} wide>
      {!rows ? "Loading…" : (
        <SortTable rows={rows} initialSort={{ key: params.filter === "nulls" ? "null_pct" : "dataset", dir: params.filter === "nulls" ? "desc" : "asc" }}
          onRowClick={(r) => onOpen(r.dataset_id)} maxHeight={560}
          columns={[
            { key: "dataset", label: "Dataset" },
            { key: "column", label: "Column", render: (r) => <span className="colname">{r.column}</span> },
            { key: "data_type", label: "Type" },
            { key: "semantic_type", label: "Meaning", render: (r) => r.semantic_type ? <span className={`sem ${r.is_pii ? "pii" : ""}`}>{r.semantic_type.replace(/_/g, " ")}</span> : "—" },
            { key: "null_count", label: "Nulls", num: true, render: (r) => fmtInt(r.null_count) },
            { key: "null_pct", label: "Null %", num: true, render: (r) => fmtPct(r.null_pct) },
            { key: "unique_count", label: "Unique", num: true, render: (r) => fmtInt(r.unique_count) },
          ]} />
      )}
    </Modal>
  );
}

export default function Dashboard({ refreshKey, onOpenDataset, onOpenScan }) {
  const [s, setS] = useState(null);
  const [drill, setDrill] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api.stats().then(setS).catch((e) => setErr(e.message)); }, [refreshKey]);
  if (err) return <div className="err">{err}</div>;
  if (!s) return <div className="muted">Loading…</div>;
  const k = s.kpis;
  if (!k.total_datasets) {
    return (
      <div className="panel empty">
        <h3>Nothing cataloged yet</h3>
        <p>Scan some files or the free demo warehouse and the dashboard fills in automatically.</p>
        <button className="btn primary" onClick={() => onOpenScan("warehouse")}>Scan warehouse</button>
      </div>
    );
  }
  const open = (id) => { setDrill(null); onOpenDataset(id); };
  const kpis = [
    { k: "Datasets", v: fmtInt(k.total_datasets), s: `${s.by_source.map((x) => `${x.datasets} ${SOURCE_LABEL[x.name] || x.name}`).join(" · ")}`, d: { kind: "ds", title: "All datasets", sort: { key: "name", dir: "asc" } } },
    { k: "Total rows", v: fmtCompact(k.total_rows), s: fmtInt(k.total_rows), d: { kind: "ds", title: "Datasets by row count", sort: { key: "row_count", dir: "desc" } } },
    { k: "Local file size", v: fmtBytes(k.local_size_bytes), s: "files on disk", d: { kind: "ds", title: "Local files by size", sort: { key: "size_bytes", dir: "desc" }, filter: (r) => r.source_type === "file" } },
    { k: "Columns", v: fmtInt(k.total_columns), s: `${s.column_types.length} data types`, d: { kind: "col", title: "All columns", params: {} } },
    { k: "Columns with nulls", v: fmtInt(k.columns_with_nulls), s: `avg completeness ${fmtPct(k.avg_completeness)}`, d: { kind: "col", title: "Columns containing nulls", params: { filter: "nulls" } } },
    { k: "PII columns", v: fmtInt(k.pii_columns), s: `in ${k.pii_datasets} dataset${k.pii_datasets === 1 ? "" : "s"}`, d: { kind: "col", title: "Columns with personal data (PII)", params: { filter: "pii" } } },
  ];

  return (
    <>
      <div className="kpis">
        {kpis.map((x) => (
          <button key={x.k} className="panel kpi" onClick={() => setDrill(x.d)}>
            <div className="k">{x.k}</div>
            <div className="v">{x.v}</div>
            <div className="s">{x.s}</div>
          </button>
        ))}
      </div>
      <div className="charts">
        <ChartCard title="Datasets by format" sub="Local file types and warehouse tables">
          <Donut data={s.by_format} colorOf={formatColor} unit="datasets" />
        </ChartCard>
        <ChartCard title="Column types" sub="Normalized data types across every source">
          <HBar data={s.column_types} colorOf={(d) => typeColor(d.name)} fmt={fmtInt}
            onClick={(d) => setDrill({ kind: "col", title: `${d.name} columns`, params: { type: d.name } })} />
        </ChartCard>
        <ChartCard title="Top datasets by row count" sub="Click a bar to open the dataset"
          onExpand={() => setDrill({ kind: "ds", title: "Datasets by row count", sort: { key: "row_count", dir: "desc" } })}>
          <HBar data={s.top_by_rows} onClick={(d) => onOpenDataset(d.id)} />
        </ChartCard>
        <ChartCard title="Top local files by size" sub="Size on disk"
          onExpand={() => setDrill({ kind: "ds", title: "Local files by size", sort: { key: "size_bytes", dir: "desc" }, filter: (r) => r.source_type === "file" })}>
          {s.top_by_size.length ? <HBar data={s.top_by_size} color={PALETTE[1]} fmt={fmtBytes} onClick={(d) => onOpenDataset(d.id)} />
            : <div className="muted" style={{ padding: 20 }}>No local files scanned yet.</div>}
        </ChartCard>
        <ChartCard title="Semantic types detected" sub="What the columns mean, inferred from names and values">
          <HBar data={s.semantic_types.slice(0, 14).map((d) => ({ ...d, name: d.name.replace(/_/g, " ") }))} color={PALETTE[2]} fmt={fmtInt}
            onClick={(d) => setDrill({ kind: "col", title: `Columns detected as “${d.name}”`, params: { semantic: d.name.replace(/ /g, "_") } })} />
        </ChartCard>
        <ChartCard title="Least complete datasets" sub="Share of non-null cells (data quality)">
          <HBar data={s.least_complete} color={PALETTE[6]} fmt={(v) => fmtPct(v)} onClick={(d) => onOpenDataset(d.id)} />
        </ChartCard>
      </div>
      {drill?.kind === "ds" && <DatasetsDrill {...drill} initialSort={drill.sort} onOpen={open} onClose={() => setDrill(null)} />}
      {drill?.kind === "col" && <ColumnsDrill {...drill} onOpen={open} onClose={() => setDrill(null)} />}
    </>
  );
}


