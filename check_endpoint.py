import json
import sqlite3 as sql
import time as t
import urllib.error as e
import urllib.request as r
from datetime import datetime as d
from datetime import timezone as tz


def check_endpoint(page_url):
    # Check one URL and return a dictionary describing the outcome.
    try:
        response = r.urlopen(page_url, timeout = 5.0)

        # HTTP status codes from 200 through 299 count as successful.
        if response.status in range(200,300):
            return {
                'ok': True,
                'status_code': response.status,
                'message': f'Page is available ({response.status}).'
            }
    except e.HTTPError as error:
        # The server replied with an HTTP error, so we can record its status code.
        return {
            'ok': False,
            'status_code': error.code,
            'message': f"Currently unable to retrieve page ({error.code} {error.reason})."
        }
    except e.URLError as error:
        # urllib can wrap a timeout inside a URLError. Check the underlying reason.
        if isinstance(error.reason, TimeoutError):
            return {
                'ok': False,
                'status_code': None,
                'message': "Request timed out."
            }
        else:
            # Other connection failures include DNS lookup errors.
            return {
                'ok': False,
                'status_code': None,
                'message': f"Connection failed: {error.reason}."
            }
    except TimeoutError:
        # A timeout can also be raised directly.
        return {
            'ok': False,
            'status_code': None,
            'message': "Request timed out."
        }

# These test URLs exercise a successful response, a DNS failure, and a 404.
connection = sql.connect("monitor.db")
create_endpoints_sql = '''CREATE TABLE IF NOT EXISTS endpoints(id INTEGER PRIMARY KEY, name TEXT NOT NULL, url TEXT NOT NULL UNIQUE)'''
connection.execute(create_endpoints_sql)
rows = connection.execute("SELECT url, name FROM endpoints ORDER BY id").fetchall()
connection.close()
url_list = []
for row in rows:
    url_list.append(row[0])
if not rows:
    raise SystemExit('No endpoints registered. Register an endpoint before running checks.')

success_count = 0
failure_count = 0
results = []

# Capture the batch start time once so all checks in this run share a UTC timestamp.
run_timestamp = d.now(tz.utc).isoformat()  # noqa: UP017

for url, name in rows:
    # Measure the full check and convert the elapsed time from seconds to milliseconds.
    request_time = t.perf_counter()
    result = check_endpoint(url)
    get_time = t.perf_counter()
    check_duration = (get_time - request_time) * 1000

    # Attach the URL, duration, and batch timestamp before saving the result.
    result['check_duration'] = check_duration
    result['url'] = url
    result['name'] = name
    result['checked_at'] = run_timestamp
    results.append(result)

    # Count the outcome for the summary and display this check.
    if result["ok"]:
        success_count += 1
    else:
        failure_count += 1
    print(f'\nPage URL: {url}\nStatus: {result['message']}\nCheck duration: {check_duration:.1f}ms\n')

print(f'Summary: {success_count} successful, {failure_count} failed.')

# Replace the latest snapshot with this run's results as readable JSON.
with open("latest_run.json", "w") as file:
    json.dump(results, file, indent=2)

connection = sql.connect("monitor.db")
create_table_sql = '''CREATE TABLE IF NOT EXISTS checks(id INTEGER PRIMARY KEY, url TEXT, checked_at TEXT, ok INTEGER, status_code INTEGER, check_duration REAL, message TEXT)'''

connection.execute(create_table_sql)
insert_check_sql = '''INSERT INTO checks(url, checked_at, ok, status_code, check_duration, message) VALUES(?, ?, ?, ?, ?, ?)'''

for result in results:
    values = (
        result["url"],
        result["checked_at"],
        result["ok"],
        result["status_code"],
        result["check_duration"],
        result["message"]
    )
    connection.execute(insert_check_sql, values)

connection.commit()
connection.close()