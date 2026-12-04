<div align="center">

# FileCatalog

### Automated metadata extraction and data cataloging for local files and cloud data warehouses

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![DuckDB](https://img.shields.io/badge/DuckDB-FFF000?logo=duckdb&logoColor=black)
![Snowflake](https://img.shields.io/badge/Snowflake-29B5E8?logo=snowflake&logoColor=white)
![Tests](https://img.shields.io/badge/tests-12%20passing-brightgreen)

</div>

---

## Overview

Teams lose a lot of time just finding and understanding data: which files exist, what each column holds, how complete the data is, and where personal information is stored. **FileCatalog** answers these questions automatically.

You point it at a folder, a single file or a data warehouse. FileCatalog then:

- discovers every dataset
- profiles every column (type, nulls, distinct values, ranges, sample values)
- detects what each column *means*, including personal data (PII)
- stores the metadata in PostgreSQL
- shows everything in a searchable web catalog with an analytics dashboard

No manual schema documentation is needed.

---

## Screenshots

### Catalog
<p align="center">
  <img src="docs/screenshots/catalog.png" width="100%" alt="Catalog view with schema profiling" />
</p>

### Dashboard
<p align="center">
  <img src="docs/screenshots/dashboard.png" width="100%" alt="Analytics dashboard" />
</p>

### Scan History
<p align="center">
  <img src="docs/screenshots/history.png" width="100%" alt="Scan history" />
</p>

---

## Key Features

| Feature | What it does |
|---|---|
| **Multi-source scanning** | Scan local files (CSV, TSV, TXT, JSON/JSONL, Parquet, Excel), Snowflake tables, or a built-in free cloud-style warehouse |
| **Full-data profiling** | Exact row counts and column statistics over the *entire* file, computed by DuckDB, not a fixed preview |
| **Column statistics** | Data type, null count/%, unique count/%, min/max, mean, standard deviation, average length and sample values |
| **Semantic type detection** | 25+ meanings detected from column names *and* values: email, phone, IP address, URL, person name, currency, latitude/longitude, date of birth, identifier, category and more |
| **PII detection** | Flags columns with personal data and highlights affected datasets |
| **Auto-tagging** | Generates tags such as `pii`, `financial`, `time-series`, `geo`, `high-nulls` and `domain:sales` |
| **Data quality score** | A completeness score for each dataset, plus a "least complete datasets" view |
| **Smart search** | Searches dataset names, column names, data types, semantic types, tags and descriptions, and shows which columns matched |
| **Safe rescans** | A true upsert refreshes metadata while keeping user tags, descriptions and scan history |
| **Background jobs** | Scans run asynchronously with live progress and a full scan history |
| **Interactive dashboard** | KPI cards and charts by format, column type, size, row count, semantic type and quality, with drill-downs |
| **Exports** | Data dictionary for the whole catalog (CSV), plus per-dataset Markdown and JSON |
| **Cost-aware warehouse scanning** | Row counts come from `INFORMATION_SCHEMA` metadata, and large tables are profiled on a random sample |

---

## Free Cloud Warehouse (no account needed)

FileCatalog includes a **free, offline data warehouse built on DuckDB** that works like Snowflake from the catalog's point of view. It has a database with several schemas, `INFORMATION_SCHEMA` metadata and SQL-based profiling.

| Schema | Contents |
|---|---|
| `TPCH_SF1` | The 8 TPC-H benchmark tables (`LINEITEM`, `ORDERS`, `CUSTOMER`, `PART`, …), with the same names and columns as Snowflake's `SNOWFLAKE_SAMPLE_DATA`. Scale factor 1 gives about 6M rows |
| `RETAIL` | Customers (with PII), products, stores, sales transactions |
| `HR` | Departments, employees, payroll |
| `WEB_ANALYTICS` | Sessions and click events (IP addresses, URLs) |

Real **Snowflake** is fully supported through the same connector interface. Add your credentials to `backend/.env`; a free 30-day Snowflake trial works.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  React + Vite + Recharts                                     │
│  Catalog · Dashboard · Scan History · Scan / Upload modals   │
└───────────────────────────┬──────────────────────────────────┘
                            │ REST API (/api/*)
┌───────────────────────────▼──────────────────────────────────┐
│  FastAPI                                                     │
│  ├── routers/     datasets · search · tags · dashboard · scan│
│  ├── services/    catalog upsert · background scan jobs      │
│  ├── profiling/   file profiler · SQL profiler ·             │
│  │                semantic & PII detection · type mapping    │
│  └── connectors/  Snowflake · DuckDB demo warehouse          │
└──────────┬──────────────────────────────┬────────────────────┘
           │                              │
   ┌───────▼────────┐          ┌──────────▼───────────┐
   │  PostgreSQL    │          │  Data sources        │
   │  metadata store│          │  Local files ·       │
   │                │          │  Snowflake · DuckDB  │
   └────────────────┘          └──────────────────────┘
```

**How profiling works:** every source becomes a SQL relation. Local files are loaded as DuckDB views, and warehouse tables are queried in place. One **shared SQL profiler** then computes all column statistics in a single aggregate query. Local files and cloud tables are therefore profiled the same way and can be compared side by side.

### Metadata model

| Table | Stores |
|---|---|
| `datasets` | Name, unique location, source, format, size, exact row count, profiled rows, completeness, description, scan timings |
| `columns` | Normalized and native type, null/unique stats, min/max/mean/std dev, sample values, semantic type, PII flag |
| `tags` | Dataset tags, either `auto` (regenerated on each scan) or `user` (never overwritten) |
| `scan_jobs` | Status, progress, errors and duration of every scan |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy 2.0 |
| Profiling engine | DuckDB, Pandas, PyArrow, OpenPyXL |
| Metadata store | PostgreSQL (SQLite fallback for quick demos) |
| Cloud connector | Snowflake Connector for Python |
| Frontend | React 18, Vite, Recharts |
| Testing | Pytest, FastAPI TestClient |

---

## Getting Started

### Prerequisites

- **Python** 3.10+
- **Node.js** 18+
- **PostgreSQL** 14+ (or Docker)

### 1. Clone the repository

```bash
git clone https://github.com/lakshi008/FileCatalog.git
cd FileCatalog
```

### 2. Set up the backend

```bash
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install -r backend/requirements.txt
cp backend/.env.example backend/.env        # Windows: copy backend\.env.example backend\.env
python scripts/make_sample_data.py          # creates demo files in sample_data/
```

### 3. Set up PostgreSQL

**With Docker:**
```bash
docker compose up -d
```

**With a local PostgreSQL install** (run in psql or the pgAdmin Query Tool):
```sql
CREATE USER catalog WITH PASSWORD 'catalog';
CREATE DATABASE filecatalog OWNER catalog;
```

> Want to skip PostgreSQL for a quick demo? Comment out `DATABASE_URL` in `backend/.env` and the app uses SQLite.

### 4. Build the frontend

```bash
cd frontend
npm install
npm run build
cd ..
```

### 5. Run the application

```bash
cd backend
python -m uvicorn app.main:app --reload --port 8000
```

Open **http://localhost:8000**. Interactive API docs are at **http://localhost:8000/docs**.

> **Windows tip:** if you see `WinError 10013`, port 8000 is in use or reserved. Use another port, for example `--port 8765`.

### Frontend development mode (optional)

```bash
cd frontend
npm run dev        # http://localhost:5173, proxies /api to the backend
```
If the backend runs on a port other than 8000, update the proxy target in `frontend/vite.config.js`.

---

## Usage

1. **Scan the free warehouse:** click **Scan warehouse → Generate data**, choose a scale factor, then **Scan tables**.
2. **Scan local files:** click **Scan path** and enter a file or folder path (for example, the project's `sample_data` folder).
3. **Upload files:** drag and drop files with **Upload**.
4. **Explore:** search for `email`, `timestamp` or `pii`. Open any dataset to see its full schema profile, add tags and a description, or export a data dictionary.
5. **Analyze:** open the **Dashboard** and click any KPI card or chart bar to drill down.

---

## Connecting Snowflake (optional)

1. Create a free trial at [signup.snowflake.com](https://signup.snowflake.com).
2. Fill in `backend/.env`:
   ```env
   SNOWFLAKE_ACCOUNT=your_account_identifier
   SNOWFLAKE_USER=your_username
   SNOWFLAKE_PASSWORD=your_password
   SNOWFLAKE_WAREHOUSE=COMPUTE_WH
   SNOWFLAKE_DATABASE=SNOWFLAKE_SAMPLE_DATA
   ```
3. Restart the backend. Then open **Scan warehouse → Snowflake → Test connection**.

---

## Configuration

All settings live in `backend/.env`:

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | PostgreSQL (local) | Metadata store connection string |
| `DEMO_WAREHOUSE_SCALE` | `0.1` | Default TPC-H scale for the demo warehouse |
| `WAREHOUSE_SAMPLE_ROWS` | `100000` | Tables larger than this are profiled on a random sample |
| `FILE_PROFILE_MAX_ROWS` | `0` | `0` profiles whole files. Set a limit for very large files |
| `SAMPLE_VALUES_PER_COLUMN` | `5` | Sample values stored per column |
| `SNOWFLAKE_*` | empty | Snowflake credentials (optional) |

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/datasets` | Search and filter datasets (`q`, `format`, `tag`, `pii`, `sort`) |
| `GET` `PATCH` `DELETE` | `/api/datasets/{id}` | Get details, update the description, remove a dataset |
| `POST` `DELETE` | `/api/datasets/{id}/tags` | Add or remove user tags |
| `POST` | `/api/datasets/{id}/rescan` | Refresh a dataset's metadata |
| `POST` | `/api/scan/path` | Scan a local file or folder |
| `POST` | `/api/scan/upload` | Upload and scan files |
| `POST` | `/api/scan/warehouse` | Scan Snowflake or demo warehouse tables |
| `GET` | `/api/jobs` · `/api/jobs/{id}` | Scan progress and history |
| `GET` | `/api/stats` | Dashboard metrics |
| `GET` | `/api/export/catalog.csv` | Full data dictionary export |

Full interactive documentation is available at `/docs` (Swagger UI).

---

## Project Structure

```
FileCatalog/
├── backend/
│   ├── app/
│   │   ├── connectors/      # Snowflake + DuckDB demo warehouse
│   │   ├── profiling/       # file & SQL profilers, semantic/PII detection
│   │   ├── routers/         # REST API endpoints
│   │   ├── services/        # catalog upsert, background jobs
│   │   ├── config.py
│   │   ├── db.py
│   │   ├── models.py
│   │   └── main.py
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/      # Catalog, Dashboard, Scan modals, Jobs
│   │   ├── api.js
│   │   └── App.jsx
│   └── package.json
├── docs/
│   └── screenshots/
├── scripts/
│   └── make_sample_data.py
├── docker-compose.yml
└── README.md
```

---

## Running Tests

```bash
cd backend
pytest -q
```

The test suite covers type normalization, semantic and PII detection, file profiling across formats, exact row counts, rescans that keep user tags, search, exports and the warehouse connector.

---

## Roadmap

- [ ] Column-level lineage between datasets
- [ ] Scheduled automatic rescans
- [ ] Additional connectors (BigQuery, MySQL, S3)
- [ ] Role-based access control
- [ ] Schema change detection and alerts

---

## Author

**Lakshitha P**
B.E. Computer Science (Data Science), Dayananda Sagar Academy of Technology and Management

[![GitHub](https://img.shields.io/badge/GitHub-lakshi008-181717?logo=github)](https://github.com/lakshi008)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Lakshitha%20P-0A66C2?logo=linkedin)](https://linkedin.com/in/lakshitha-p-52728137a)

---

<div align="center">
If you find this project useful, consider giving it a ⭐
</div>