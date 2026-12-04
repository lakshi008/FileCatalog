async function request(path, { method = "GET", body, form } = {}) {
  const opts = { method, headers: {} };
  if (form) opts.body = form;
  else if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = (data && data.detail) || res.statusText;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return data;
}

const qs = (params) =>
  new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v !== undefined && v !== false)).toString();

export const api = {
  datasets: (params = {}) => request(`/api/datasets?${qs(params)}`),
  dataset: (id) => request(`/api/datasets/${id}`),
  updateDataset: (id, body) => request(`/api/datasets/${id}`, { method: "PATCH", body }),
  deleteDataset: (id) => request(`/api/datasets/${id}`, { method: "DELETE" }),
  addTag: (id, name) => request(`/api/datasets/${id}/tags`, { method: "POST", body: { name } }),
  removeTag: (id, name) => request(`/api/datasets/${id}/tags/${encodeURIComponent(name)}`, { method: "DELETE" }),
  rescan: (id) => request(`/api/datasets/${id}/rescan`, { method: "POST" }),
  rescanAll: () => request(`/api/rescan`, { method: "POST", body: {} }),
  tags: () => request(`/api/tags`),
  stats: () => request(`/api/stats`),
  columns: (params = {}) => request(`/api/columns?${qs(params)}`),
  scanPath: (path, recursive) => request(`/api/scan/path`, { method: "POST", body: { path, recursive } }),
  upload: (files) => {
    const form = new FormData();
    for (const f of files) form.append("files", f);
    return request(`/api/scan/upload`, { method: "POST", form });
  },
  scanWarehouse: (body) => request(`/api/scan/warehouse`, { method: "POST", body }),
  connectors: () => request(`/api/connectors`),
  generateDemo: (scale) => request(`/api/connectors/demo_warehouse/generate`, { method: "POST", body: { scale } }),
  testConnector: (id) => request(`/api/connectors/${id}/test`, { method: "POST" }),
  jobs: () => request(`/api/jobs`),
  job: (id) => request(`/api/jobs/${id}`),
};
