import sqlite3 as sql
from urllib.parse import urlsplit

name = input("Endpoint name: ").strip()
url = input("Endpoint URL: ").strip()

if not name or not url:
    raise SystemExit("Endpoint name and URL required.")

parsed_url = urlsplit(url)

if parsed_url.scheme not in ("http", "https") or not parsed_url.hostname:
    raise SystemExit('Enter a full HTTP or HTTPS URL, such as https://example.org.') 

connection = sql.connect("monitor.db")

create_endpoints_sql = """CREATE TABLE IF NOT EXISTS endpoints (id INTEGER PRIMARY KEY, name TEXT NOT NULL, url TEXT NOT NULL UNIQUE)"""

connection.execute(create_endpoints_sql)

try:
    connection.execute(
        "INSERT INTO endpoints (name, url) VALUES (?, ?)",
        (name, url),
    )
    connection.commit()
except sql.IntegrityError:
    raise SystemExit("That URL is already registered.")
finally:
    connection.close()
print(f'Registered {name} ({url}).')