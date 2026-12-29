(() => {
  const form = document.getElementById("agri-checklist-form");
  if (!form) return;
  const status = document.getElementById("agri-checklist-status");
  const download = document.getElementById("agri-checklist-download");
  const button = form.querySelector("button[type=submit]");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.hidden = false;
    status.dataset.kind = "";
    status.textContent = "Sending...";
    download.hidden = true;
    if (button) button.disabled = true;
    try {
      const res = await fetch("/api/agribusiness-checklist", {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        status.dataset.kind = "error";
        status.textContent = data.message || "Please check the form and try again.";
        return;
      }
      status.textContent = "Thank you. Your pre-spring farm coverage checklist is ready.";
      if (data.download) {
        download.hidden = false;
        const link = download.querySelector("a");
        if (link) {
          link.href = data.download;
          link.setAttribute("download", "pre-spring-farm-coverage-checklist.pdf");
        }
      }
    } catch (err) {
      status.dataset.kind = "error";
      status.textContent = "Something went wrong. Please call or text (740) 642-3333.";
    } finally {
      if (button) button.disabled = false;
    }
  });
})();
