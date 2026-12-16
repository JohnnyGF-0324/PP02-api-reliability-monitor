const failedOnly = document.querySelector("#failed-only");
const errorMessage = document.querySelector("#error-message");
const loadingMessage = document.querySelector("#loading-message");
const emptyMessage = document.querySelector("#empty-message");
const endpointSelect = document.querySelector("#endpoint-select");
const historyLoading = document.querySelector("#history-loading");
const historyError = document.querySelector("#history-error");
const historyEmpty =document.querySelector("#history-empty");
const historySummary =document.querySelector("#history-summary");

let historyData = [];

failedOnly.addEventListener("change", () => {
    const checkRows = document.querySelectorAll("#check-rows tr");
    for (const row of checkRows) {
        const hasFailure = row.querySelector(".status-failed") !== null;
        row.hidden = failedOnly.checked && !hasFailure;
    }
});

async function loadLatestRun() {
    try {
        const freshResponse = await fetch("latest_run.json");

        if (!freshResponse.ok) {
            throw new Error(`HTTP error: ${freshResponse.status}`);
        }
        const checks = await freshResponse.json();
        if (checks.length === 0) {
            emptyMessage.hidden = false;
            document.querySelector("#endpoints-checked").textContent = 0;
            document.querySelector("#successful-checks").textContent = 0;
            document.querySelector("#failed-checks").textContent = 0;
            return;
        }

        let successfulCount = 0;
        for (const check of checks) {
            if (check.ok) {
                successfulCount += 1;
            }
        }
        document.querySelector("#successful-checks").textContent = successfulCount;
        const failedCount = checks.length - successfulCount;

        const tableBody = document.querySelector("#check-rows");
        for (const check of checks) {
            const row = tableBody.insertRow();
            row.insertCell().textContent = check.name;
            const resultCell = row.insertCell();
            const badge = document.createElement("span");
            resultCell.append(badge);
            badge.textContent = check.message;
            badge.classList.add("status-badge");

            if (check.ok) {
                badge.classList.add("status-success");
            } else {
                badge.classList.add("status-failed");
            }
            row.insertCell().textContent = check.check_duration.toFixed(1) + " ms";
        }

        document.querySelector("#failed-checks").textContent = failedCount;
        document.querySelector("#endpoints-checked").textContent = checks.length;
        failedOnly.disabled = false;
    } catch (error) {
        errorMessage.textContent = "Unable to load the latest monitoring results.";
        errorMessage.hidden = false;
        console.error(error);
    } finally {
        loadingMessage.hidden = true;
    }
}

loadLatestRun();

async function loadHistory() {
    try {
        const response = await fetch("history.json");

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        historyData = await response.json();

        if (!Array.isArray(historyData)) {
            throw new Error("Invalid historical data format");
        }

        if (historyData.length === 0) {
            historyEmpty.hidden = false;
            return;
        }

        const uniqueEndpoints = new Set();

        for (const record of historyData) {
            uniqueEndpoints.add(record.url);
        }

        for (const url of uniqueEndpoints) {
            const option = document.createElement("option");
            option.value = url;
            option.textContent = url;
            endpointSelect.append(option);
        }

        endpointSelect.disabled = false;

    } catch (error) {
        historyError.textContent = "Unable to load historical monitoring data.";
        historyError.hidden = false;
        console.error(error);
    } finally {
        historyLoading.hidden = true;
    }
}

loadHistory();