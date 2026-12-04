"""Create realistic local sample files in ./sample_data for demoing the Scan Path feature.

    python scripts/make_sample_data.py            # default sizes
    python scripts/make_sample_data.py --big      # 500k-row sales file (~45 MB)
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

OUT = Path(__file__).resolve().parent.parent / "sample_data"
rng = np.random.default_rng(42)

COUNTRIES = ["United Kingdom", "India", "Germany", "France", "Netherlands", "Spain", "Australia", "Japan",
             "United States", "Singapore"]
FIRST = ["Aarav", "Priya", "Rahul", "Ananya", "Vikram", "Sneha", "Arjun", "Kavya", "Emma", "Liam", "Olivia",
         "Noah", "Sophia", "Lucas", "Hiro", "Fatima", "Omar", "Lena", "Jonas", "Sara"]
LAST = ["Sharma", "Patel", "Reddy", "Iyer", "Nair", "Gupta", "Smith", "Johnson", "Brown", "Garcia", "Tanaka",
        "Khan", "Schmidt", "Rossi", "Silva"]
ITEMS = ["WHITE HANGING HEART T-LIGHT HOLDER", "REGENCY CAKESTAND 3 TIER", "JUMBO BAG RED RETROSPOT",
         "PARTY BUNTING", "LUNCH BAG RED RETROSPOT", "ASSORTED COLOUR BIRD ORNAMENT", "SET OF 3 CAKE TINS PANTRY",
         "PACK OF 72 RETROSPOT CAKE CASES", "NATURAL SLATE HEART CHALKBOARD", "HEART OF WICKER SMALL",
         "VINTAGE SNAP CARDS", "PAPER CHAIN KIT 50'S CHRISTMAS", "SPOTTY BUNTING", "RABBIT NIGHT LIGHT",
         "ALARM CLOCK BAKELIKE RED", "CHILLI LIGHTS", "DOORMAT KEEP CALM AND COME IN", "SMALL POPCORN HOLDER"]


def sales(n: int) -> pd.DataFrame:
    inv = 536365 + np.sort(rng.integers(0, n // 8, n))
    item = rng.integers(0, len(ITEMS), n)
    desc = np.array(ITEMS, dtype=object)[item]
    desc[rng.random(n) < 0.003] = None
    cust = rng.integers(12346, 18288, n).astype(float)
    cust[rng.random(n) < 0.2] = np.nan
    ts = pd.Timestamp("2010-12-01 08:26") + pd.to_timedelta(np.sort(rng.integers(0, 373 * 24 * 60, n)), unit="m")
    return pd.DataFrame({
        "InvoiceNo": [("C" if r < 0.02 else "") + str(i) for i, r in zip(inv, rng.random(n))],
        "StockCode": (85000 + item * 7).astype(str),
        "Description": desc,
        "Quantity": rng.integers(1, 25, n),
        "InvoiceDate": ts.strftime("%Y-%m-%d %H:%M:%S"),
        "UnitPrice": np.round(rng.gamma(2.0, 2.2, n), 2),
        "CustomerID": cust,
        "Country": rng.choice(COUNTRIES, n, p=[.6, .08, .06, .06, .04, .04, .03, .03, .03, .03]),
    })


def customers(n: int) -> list[dict]:
    out = []
    for i in range(1, n + 1):
        fn, ln = rng.choice(FIRST), rng.choice(LAST)
        out.append({
            "customer_id": 10000 + i,
            "first_name": fn, "last_name": ln,
            "email": f"{fn.lower()}.{ln.lower()}{i}@example.com",
            "phone": None if rng.random() < 0.1 else f"+91 {rng.integers(70000, 99999)} {rng.integers(10000, 99999)}",
            "country": str(rng.choice(COUNTRIES)),
            "signup_date": str(pd.Timestamp("2020-01-01") + pd.Timedelta(days=int(rng.integers(0, 1800)))),
            "is_premium": bool(rng.random() < 0.25),
            "lifetime_value": round(float(rng.gamma(2, 300)), 2),
        })
    return out


def main(big: bool) -> None:
    OUT.mkdir(exist_ok=True)
    (OUT / "archive").mkdir(exist_ok=True)

    sales(500_000 if big else 60_000).to_csv(OUT / "sales_invoices.csv", index=False)

    with open(OUT / "customers.json", "w", encoding="utf-8") as f:
        json.dump(customers(3000), f, indent=1)

    n = 400
    products = pd.DataFrame({
        "product_id": range(1, n + 1),
        "sku": [f"SKU-{i:05d}" for i in range(1, n + 1)],
        "product_name": [f"{rng.choice(['Classic', 'Smart', 'Eco', 'Pro'])} {rng.choice(['Lamp', 'Mug', 'Bag', 'Clock'])}"
                         for _ in range(n)],
        "category": rng.choice(["Home", "Kitchen", "Gifts", "Decor"], n),
        "unit_price": np.round(rng.uniform(1, 80, n), 2),
        "launch_date": pd.Timestamp("2018-01-01") + pd.to_timedelta(rng.integers(0, 2000, n), unit="D"),
        "in_stock": rng.random(n) > 0.1,
    })
    suppliers = pd.DataFrame({
        "supplier_id": range(1, 41),
        "supplier_name": [f"Supplier {chr(65 + i % 26)}{i}" for i in range(40)],
        "contact_email": [f"sales{i}@supplier{i}.com" for i in range(40)],
        "city": rng.choice(["Bengaluru", "Mumbai", "London", "Berlin", "Tokyo"], 40),
        "rating": np.round(rng.uniform(2.5, 5, 40), 1),
    })
    with pd.ExcelWriter(OUT / "products.xlsx") as xw:
        products.to_excel(xw, sheet_name="Products", index=False)
        suppliers.to_excel(xw, sheet_name="Suppliers", index=False)

    m = 25_000
    pd.DataFrame({
        "timestamp": (pd.Timestamp("2025-03-01") + pd.to_timedelta(np.sort(rng.integers(0, 30 * 86400, m)), unit="s"))
        .strftime("%Y-%m-%d %H:%M:%S"),
        "ip_address": [f"{a}.{b}.{c}.{d}" for a, b, c, d in rng.integers(1, 255, (m, 4))],
        "method": rng.choice(["GET", "POST", "PUT", "DELETE"], m, p=[.75, .18, .05, .02]),
        "url": [f"https://api.example.com/{p}" for p in rng.choice(["users", "orders", "products", "cart", "login"], m)],
        "status": rng.choice([200, 201, 301, 404, 500], m, p=[.8, .05, .05, .07, .03]),
        "response_ms": np.round(rng.lognormal(4, 0.6, m), 1),
        "user_agent": rng.choice(["Mozilla/5.0 (Windows NT 10.0)", "Mozilla/5.0 (Macintosh)", "curl/8.4", None], m),
    }).to_csv(OUT / "web_logs.tsv", sep="\t", index=False)

    k = 200_000
    readings = pd.DataFrame({
        "sensor_id": rng.integers(1, 120, k),
        "reading_ts": pd.Timestamp("2025-01-01") + pd.to_timedelta(np.sort(rng.integers(0, 90 * 86400, k)), unit="s"),
        "temperature_c": np.round(rng.normal(24, 4, k), 2),
        "humidity_pct": np.round(rng.uniform(20, 90, k), 1),
        "latitude": np.round(12.97 + rng.normal(0, 0.05, k), 6),
        "longitude": np.round(77.59 + rng.normal(0, 0.05, k), 6),
        "battery_ok": rng.random(k) > 0.03,
    })
    readings.loc[rng.random(k) < 0.04, "humidity_pct"] = np.nan
    readings.to_parquet(OUT / "sensor_readings.parquet", index=False)

    t = 1500
    pd.DataFrame({
        "ticket_id": [f"TCK-{i:06d}" for i in range(1, t + 1)],
        "opened_at": (pd.Timestamp("2025-01-01") + pd.to_timedelta(rng.integers(0, 200 * 86400, t), unit="s"))
        .strftime("%Y-%m-%d %H:%M:%S"),
        "priority": rng.choice(["low", "medium", "high", "urgent"], t),
        "channel": rng.choice(["email", "chat", "phone"], t),
        "summary": rng.choice(["Unable to login after password reset on the mobile app",
                               "Payment failed but amount was debited from my account",
                               "Requesting an invoice copy for the last order placed",
                               "Delivery delayed beyond the promised date, need an update"], t),
        "resolved": rng.choice(["Y", "N"], t, p=[.7, .3]),
    }).to_csv(OUT / "support_tickets.txt", sep="|", index=False)

    with open(OUT / "archive" / "orders_2024.jsonl", "w", encoding="utf-8") as f:
        for i in range(5000):
            f.write(json.dumps({
                "order_id": f"ORD-{2024_00000 + i}",
                "customer_id": int(rng.integers(10001, 13000)),
                "order_date": str(pd.Timestamp("2024-01-01") + pd.Timedelta(days=int(rng.integers(0, 365)))),
                "items": int(rng.integers(1, 6)),
                "total_amount": round(float(rng.gamma(2, 40)), 2),
                "coupon_code": None if rng.random() < 0.7 else str(rng.choice(["SAVE10", "FESTIVE", "NEW50"])),
            }) + "\n")
    print(f"Sample data written to {OUT}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--big", action="store_true", help="write a 500k-row sales CSV")
    main(ap.parse_args().big)
