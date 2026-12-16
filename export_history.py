import sqlite3 as sql
import json
from pathlib import Path


if not Path("monitor.db").is_file():
    raise SystemExit('No saved history yet. Run check_endpoint.py first.')

connection = sql.connect("monitor.db")
connection.row_factory = sql.Row
all_results = connection.execute("""
    SELECT url, checked_at, ok, status_code, check_duration, message 
    FROM checks 
    ORDER BY checked_at ASC, id;
""").fetchall()
connection.close()

history = []

for row in all_results:
    record = dict(row)
    record["ok"] = bool(record["ok"])
    history.append(record)

with open("history.json", "w", encoding="utf-8") as file:
    json.dump(history, file, indent=2)

print(f"Successfully exported {len(history)} historical checks to history.json.")