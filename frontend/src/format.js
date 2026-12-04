export const fmtInt = (n) => (n === null || n === undefined ? "—" : Number(n).toLocaleString("en-US"));

export function fmtBytes(b) {
  if (b === null || b === undefined) return "—";
  if (b < 1024) return `${b} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = b / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 100 ? 0 : 1)} ${units[i]}`;
}

export function fmtCompact(n) {
  if (n === null || n === undefined) return "—";
  if (Math.abs(n) >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (Math.abs(n) >= 1e4) return `${(n / 1e3).toFixed(1)}K`;
  return fmtInt(n);
}

export const fmtPct = (p, digits = 1) => (p === null || p === undefined ? "—" : `${(p * 100).toFixed(digits)}%`);

export function fmtNum(v) {
  if (v === null || v === undefined) return "—";
  if (Math.abs(v) >= 1e6 || (v !== 0 && Math.abs(v) < 0.01)) return v.toExponential(2);
  return Number(v.toFixed(2)).toLocaleString("en-US");
}

export function timeAgo(iso) {
  if (!iso) return "—";
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString();
}

export const fmtMs = (ms) => (ms === null || ms === undefined ? "—" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);

// Categorical palette (validated order) - colour follows the entity, never its rank.
export const PALETTE = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];

const FORMAT_ORDER = ["SNOWFLAKE", "CSV", "XLSX", "JSON", "PARQUET", "TSV", "WAREHOUSE", "TXT", "XLS"];
export const formatColor = (f) => PALETTE[Math.max(0, FORMAT_ORDER.indexOf(f)) % PALETTE.length];

const TYPE_ORDER = ["VARCHAR", "INTEGER", "DECIMAL", "DOUBLE", "TIMESTAMP", "DATE", "BOOLEAN", "FLOAT"];
export const typeColor = (t) => {
  const i = TYPE_ORDER.indexOf(t);
  return i >= 0 ? PALETTE[i] : "#9a9a9a";
};

export const SOURCE_LABEL = { file: "Local file", demo_warehouse: "Demo warehouse", snowflake: "Snowflake" };

export function formatLabel(ds) {
  if (ds.format !== "TABLE") return ds.format;
  return ds.source_type === "snowflake" ? "SNOWFLAKE" : "WAREHOUSE";
}
