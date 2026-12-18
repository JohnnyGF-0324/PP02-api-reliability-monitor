const failedOnly = document.querySelector("#failed-only");
const errorMessage = document.querySelector("#error-message");
const loadingMessage = document.querySelector("#loading-message");
const emptyMessage = document.querySelector("#empty-message");
const endpointSelect = document.querySelector("#endpoint-select");
const historyLoading = document.querySelector("#history-loading");
const historyError = document.querySelector("#history-error");
const historyEmpty = document.querySelector("#history-empty");
const historySummary = document.querySelector("#history-summary");
const chartContainer = document.querySelector("#chart-container");
const chartCanvas = document.querySelector("#response-time-chart");
const chartEmpty = document.querySelector("#chart-empty");
const chartWrapper = document.querySelector(".chart-wrapper");

let historyData = [];
let responseTimeChart = null;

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

endpointSelect.addEventListener("change", () => {
    const selectedUrl = endpointSelect.value;

    if (selectedUrl === "") {
        historySummary.hidden = true;
        chartContainer.hidden = true;
        return;
    }

    const endpointHistory = historyData.filter(
        record => record.url === selectedUrl
    );

    const totalChecks = endpointHistory.length;
    
    const successfulChecks = endpointHistory.filter(
        record => record.ok
    );

    const successRate = (successfulChecks.length / totalChecks) * 100;

    document.querySelector("#history-total").textContent = totalChecks;

    document.querySelector("#history-success-rate").textContent = successRate.toFixed(1) + "%";

    const averageDurationElement = document.querySelector(
        "#history-average-duration"
    )

    if (successfulChecks.length > 0) {
        const totatDuration = successfulChecks.reduce(
            (total, record) => total + record.check_duration,
            0
        );

        const averageDuration = totatDuration / successfulChecks.length;

        averageDurationElement.textContent = averageDuration.toFixed(1) + " ms";
    } else {
        averageDurationElement.textContent = "N/A";
    }

    historySummary.hidden = false;

    const chartData = endpointHistory.map(record => ({
        x: new Date(record.checked_at).getTime(),
        y: record.ok ? record.check_duration : null
    }));

    if (responseTimeChart !== null) {
        responseTimeChart.destroy();
        responseTimeChart = null;
    }

    chartContainer.hidden = false;
    
    if (successfulChecks.length === 0) {
        chartEmpty.hidden = false;
        chartWrapper.hidden = true;
        return;
    }

    chartEmpty.hidden = true;
    chartWrapper.hidden = false;

    responseTimeChart = new Chart(chartCanvas, {
        type: "line",
        data: {
            datasets: [
                {
                    label: "Response time (ms)",
                    data: chartData,
                    borderColor: "#2563eb",
                    backgroundColor: "#2563eb",
                    borderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    pointBackgroundColor: "#ffffff",
                    pointBorderColor: "#2563eb",
                    pointBorderWidth: 2,
                    pointHoverBackgroundColor: "#2563eb",
                    pointHoverBorderColor: "#ffffff",
                    pointHoverBorderWidth: 2,
                    tension: 0,
                    spanGaps: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: "index",
                intersect: false
            },
            plugins:{
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: "#172033",
                    titleColor: "#ffffff",
                    bodyColor: "#ffffff",
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: false,
                    callbacks: {
                        title: itmes => {
                            return new Date(itmes[0].parsed.x).toLocaleString("en-GB");
                        },
                        label: context => {
                            return `Response time: ${context.parsed.y.toFixed(1)} ms`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: "Response time (ms)"
                    }
                },
                x: {
                    type: "linear",
                    title: {
                        display: true,
                        text: "Check date and time"
                    },
                    ticks: {
                        maxTicksLimit: 8,
                        maxRotation: 0,
                        callback: value => {
                            return new Date(value).toLocaleString("en-GB", {
                                day: "2-digit",
                                month: "short",
                                hour: "2-digit",
                                minute: "2-digit"
                            });
                        }
                    }
                }
            }
        }
    });
});