# API Reliability Monitor

A Python command-line tool that checks HTTP endpoints and tracks their reliability over time. It reports HTTP status codes, timeouts, connection failures, and how long each check took.

## Quick start

Requires Python 3.12 or later. The project uses only the Python standard library.

Run these commands from the project folder.

### 1. Register an endpoint

```powershell
python register_endpoint.py
```

Enter a name and a full HTTP or HTTPS URL. For example:

```text
Endpoint name: Python Docs
Endpoint URL: https://docs.python.org
```

Run the command again to add more endpoints. Each URL can be registered once.

### 2. Run the checks

```powershell
python check_endpoint.py
```

The monitor sends a GET request to each registered endpoint and prints the outcome and duration of each check. It counts HTTP `2xx` responses as successful and prints a summary at the end.

### 3. Review the history

```powershell
python read_history.py
```

After at least one run, choose a URL from the numbered menu. The report shows how many checks succeeded, the success rate, and the average duration of successful checks.

## Output files

- `monitor.db` stores registered endpoints and check history in SQLite.
- `latest_run.json` contains a snapshot of the most recent run.

Both files are generated locally and ignored by Git.