const failedOnly = document.querySelector("#failed-only");
const checkRows = document.querySelectorAll("#check-rows tr");

failedOnly.addEventListener("change", () => {
    for (const row of checkRows) {
        const hasFailure = row.querySelector(".status-failed") !== null;
        row.hidden = failedOnly.checked && !hasFailure;
    }
});