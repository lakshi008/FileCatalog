import { useCallback, useState } from "react";
import CatalogView from "./components/CatalogView.jsx";
import { Icon } from "./components/common.jsx";
import Dashboard from "./components/Dashboard.jsx";
import { History, JobTray } from "./components/Jobs.jsx";
import { ScanPathModal, UploadModal, WarehouseModal } from "./components/ScanModals.jsx";

export default function App() {
  const [view, setView] = useState("catalog");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [modal, setModal] = useState(null);
  const [jobIds, setJobIds] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const addJob = useCallback((id) => setJobIds((j) => [...j, id]), []);
  const dismiss = useCallback((id) => setJobIds((j) => j.filter((x) => x !== id)), []);
  const onFinished = useCallback(() => setRefreshKey((k) => k + 1), []);
  const openDataset = (id) => { setSelectedId(id); setQuery(""); setView("catalog"); };

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round"><path d="M5 7h14M5 12h14M5 17h9" /></svg>
          </span>
          FileCatalog
        </div>
        <nav className="tabs">
          {[["catalog", "Catalog"], ["dashboard", "Dashboard"], ["history", "Scan history"]].map(([k, l]) => (
            <button key={k} className={`tab ${view === k ? "active" : ""}`} onClick={() => setView(k)}>{l}</button>
          ))}
        </nav>
        <div className="search">
          <Icon name="search" size={15} />
          <input value={query} onChange={(e) => { setQuery(e.target.value); setView("catalog"); }}
            placeholder="Search datasets, columns, types, tags… (e.g. email, timestamp, pii)" aria-label="Search catalog" />
          {query && <button className="btn ghost small" onClick={() => setQuery("")} aria-label="Clear">×</button>}
        </div>
        <div className="top-actions">
          <button className="btn" onClick={() => setModal("path")} title="Scan a local file or folder"><Icon name="folder" size={15} /><span className="label">Scan path</span></button>
          <button className="btn" onClick={() => setModal("upload")} title="Upload files"><Icon name="upload" size={15} /><span className="label">Upload</span></button>
          <button className="btn primary" onClick={() => setModal("warehouse")} title="Scan Snowflake or the free demo warehouse"><Icon name="cloud" size={15} /><span className="label">Scan warehouse</span></button>
        </div>
      </header>
      <main>
        {view === "catalog" && (
          <CatalogView query={query} selectedId={selectedId} onSelect={setSelectedId} refreshKey={refreshKey}
            onJob={addJob} onOpenScan={setModal} />
        )}
        {view === "dashboard" && <Dashboard refreshKey={refreshKey} onOpenDataset={openDataset} onOpenScan={setModal} />}
        {view === "history" && <History refreshKey={refreshKey} />}
      </main>
      {modal === "path" && <ScanPathModal onClose={() => setModal(null)} onJob={addJob} />}
      {modal === "upload" && <UploadModal onClose={() => setModal(null)} onJob={addJob} />}
      {modal === "warehouse" && <WarehouseModal onClose={() => setModal(null)} onJob={addJob} jobsVersion={refreshKey} />}
      <JobTray jobIds={jobIds} onFinished={onFinished} onDismiss={dismiss} />
    </>
  );
}
