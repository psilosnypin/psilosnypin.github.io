(function () {
  "use strict";

  var root = document.getElementById("pc-app");
  if (!root) return;

  var tabUpload = document.getElementById("pc-tab-upload");
  var tabQuestions = document.getElementById("pc-tab-questions");
  var panelUpload = document.getElementById("pc-panel-upload");
  var panelQuestions = document.getElementById("pc-panel-questions");

  var dropzone = document.getElementById("pc-dropzone");
  var fileInput = document.getElementById("pc-file-input");
  var pickBtn = document.getElementById("pc-pick-btn");
  var fileListEl = document.getElementById("pc-file-list");
  var lineSelect = document.getElementById("pc-line-select");
  var analyzeBtn = document.getElementById("pc-analyze-btn");
  var questionsForm = document.getElementById("pc-questions-form");
  var inputStatus = document.getElementById("pc-input-status");

  var inputCard = document.getElementById("pc-input-card");
  var loadingCard = document.getElementById("pc-loading-card");
  var resultsCard = document.getElementById("pc-results-card");
  var resetBtn = document.getElementById("pc-reset-btn");

  var resLineBadge = document.getElementById("pc-res-line");
  var resTitle = document.getElementById("pc-res-title");
  var resSub = document.getElementById("pc-res-sub");
  var flagsWrap = document.getElementById("pc-flags-wrap");
  var flagsGrid = document.getElementById("pc-flags-grid");
  var tableEl = document.getElementById("pc-compare-table");
  var gapGrid = document.getElementById("pc-gap-grid");

  var pdfForm = document.getElementById("pc-pdf-form");
  var pdfStatus = document.getElementById("pc-pdf-status");
  var pdfDownloadWrap = document.getElementById("pc-pdf-download-wrap");
  var pdfDownloadBtn = document.getElementById("pc-pdf-download-btn");

  var shopToggleBtn = document.getElementById("pc-shop-toggle-btn");
  var shopForm = document.getElementById("pc-shop-form");
  var shopSummaryEl = document.getElementById("pc-shop-summary");
  var shopStatus = document.getElementById("pc-shop-status");

  var MAX_FILES = 4;
  var MAX_BYTES = 10 * 1024 * 1024;
  var ALLOWED_EXT = /\.(pdf|jpe?g|png|webp)$/i;
  var DEFAULT_LABELS = ["Current Policy", "Quote A", "Quote B", "Quote C"];

  var files = []; // { file: File, label: string }
  var currentReport = null;
  var lastPdfBase64 = "";

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatBytes(n) {
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return Math.round(n / 1024) + " KB";
    return (n / (1024 * 1024)).toFixed(1) + " MB";
  }

  function formatPhone(val) {
    var d = String(val || "").replace(/\D/g, "").slice(0, 10);
    if (d.length <= 3) return d;
    if (d.length <= 6) return "(" + d.slice(0, 3) + ") " + d.slice(3);
    return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  }

  function showStatus(el, msg, kind) {
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = "";
      el.className = "pc-status-msg";
      return;
    }
    el.hidden = false;
    el.className = "pc-status-msg is-" + (kind || "info");
    el.textContent = msg;
  }

  function switchMode(mode) {
    var isUpload = mode === "upload";
    tabUpload.setAttribute("aria-selected", isUpload ? "true" : "false");
    tabQuestions.setAttribute("aria-selected", isUpload ? "false" : "true");
    panelUpload.hidden = !isUpload;
    panelQuestions.hidden = isUpload;
    showStatus(inputStatus, "");
  }

  tabUpload.addEventListener("click", function () { switchMode("upload"); });
  tabQuestions.addEventListener("click", function () { switchMode("questions"); });

  function renderFileList() {
    fileListEl.innerHTML = "";
    files.forEach(function (entry, idx) {
      var row = document.createElement("div");
      row.className = "pc-file-item";
      row.innerHTML =
        '<div class="pc-file-meta"><strong>' + esc(entry.file.name) + '</strong><span>' + esc(formatBytes(entry.file.size)) + '</span></div>' +
        '<div class="pc-file-label-wrap"><label for="pc-fl-' + idx + '">Column label</label><input id="pc-fl-' + idx + '" type="text" maxlength="40" value="' + esc(entry.label) + '"></div>' +
        '<button type="button" class="pc-file-remove" data-idx="' + idx + '">Remove</button>';
      row.querySelector("input").addEventListener("input", function (ev) {
        files[idx].label = ev.target.value;
      });
      row.querySelector(".pc-file-remove").addEventListener("click", function () {
        files.splice(idx, 1);
        renderFileList();
      });
      fileListEl.appendChild(row);
    });
    analyzeBtn.disabled = files.length === 0;
  }

  function addFiles(incoming) {
    showStatus(inputStatus, "");
    var list = Array.prototype.slice.call(incoming || []);
    for (var i = 0; i < list.length; i++) {
      if (files.length >= MAX_FILES) {
        showStatus(inputStatus, "You can compare up to 4 documents at once.", "info");
        break;
      }
      var f = list[i];
      if (!ALLOWED_EXT.test(f.name) && !/^image\/(jpeg|png|webp)$|^application\/pdf$/i.test(f.type || "")) {
        showStatus(inputStatus, "Skipped " + f.name + ". Please upload PDF, JPG, PNG, or WEBP files.", "error");
        continue;
      }
      if (f.size > MAX_BYTES) {
        showStatus(inputStatus, "Skipped " + f.name + ". Each file must be 10 MB or smaller.", "error");
        continue;
      }
      files.push({ file: f, label: DEFAULT_LABELS[files.length] || ("Document " + (files.length + 1)) });
    }
    renderFileList();
  }

  pickBtn.addEventListener("click", function (ev) {
    ev.stopPropagation();
    fileInput.click();
  });
  dropzone.addEventListener("click", function () { fileInput.click(); });
  dropzone.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener("change", function () {
    addFiles(fileInput.files);
    fileInput.value = "";
  });
  dropzone.addEventListener("dragover", function (ev) {
    ev.preventDefault();
    dropzone.classList.add("is-dragover");
  });
  dropzone.addEventListener("dragleave", function () {
    dropzone.classList.remove("is-dragover");
  });
  dropzone.addEventListener("drop", function (ev) {
    ev.preventDefault();
    dropzone.classList.remove("is-dragover");
    addFiles(ev.dataTransfer && ev.dataTransfer.files);
  });

  function setView(which) {
    inputCard.hidden = which !== "input";
    loadingCard.hidden = which !== "loading";
    resultsCard.hidden = which !== "results";
  }

  function statusLabel(st) {
    if (st === "looks_solid") return "Looks solid";
    if (st === "worth_reviewing") return "Worth reviewing";
    return "Not shown";
  }

  function renderResults(data) {
    currentReport = data;
    lastPdfBase64 = "";
    pdfDownloadWrap.hidden = true;
    showStatus(pdfStatus, "");
    showStatus(shopStatus, "");

    resLineBadge.textContent = data.policy_line || "Policy Review";
    var docCount = (data.documents || []).length;
    resTitle.textContent = data.mode === "questions"
      ? "Your Plain-English Coverage Gap Check"
      : (docCount > 1 ? "Side-by-Side Comparison (" + docCount + " Documents)" : "Your Policy Breakdown & Gap Check");
    resSub.textContent = data.ai_status === "fallback"
      ? "We could not auto-read every line from the file, so a licensed Stockton-Hill producer can review it personally for you."
      : "Prices shown below come strictly from your own uploaded documents. Stockton-Hill Insurance does not generate automated pricing here.";

    // Tradeoff flags
    var flags = Array.isArray(data.tradeoff_flags) ? data.tradeoff_flags : [];
    if (flags.length) {
      flagsWrap.hidden = false;
      flagsGrid.innerHTML = flags.map(function (fl) {
        var cls = fl.severity === "info" ? "pc-flag-card is-info" : "pc-flag-card";
        return '<div class="' + cls + '"><strong>' + esc(fl.title) + '</strong><p>' + esc(fl.detail) + '</p></div>';
      }).join("");
    } else {
      flagsWrap.hidden = true;
      flagsGrid.innerHTML = "";
    }

    // Aligned comparison table
    var docs = Array.isArray(data.documents) ? data.documents : [];
    var rows = Array.isArray(data.comparison_rows) ? data.comparison_rows : [];
    var thead = "<thead><tr><th>Coverage / Item</th>" + docs.map(function (d) {
      return "<th>" + esc(d.label) + (d.doc_type ? "<small>" + esc(d.doc_type) + "</small>" : "") + "</th>";
    }).join("") + "</tr></thead>";

    var sections = ["Price (from your documents)", "Coverages & Limits", "Deductibles"];
    var tbody = "<tbody>";
    sections.forEach(function (secName) {
      var secRows = rows.filter(function (r) { return r.section === secName; });
      if (!secRows.length) return;
      tbody += '<tr class="pc-group-row"><td colspan="' + (docs.length + 1) + '">' + esc(secName) + "</td></tr>";
      secRows.forEach(function (r) {
        tbody += '<tr><td><span class="pc-row-label">' + esc(r.label) + '</span>' +
          (r.note ? '<span class="pc-row-note">' + esc(r.note) + '</span>' : '') + '</td>';
        docs.forEach(function (_d, idx) {
          var v = (r.values && r.values[idx]) ? String(r.values[idx]) : "Not shown";
          var muted = /not shown|not listed|n\/a/i.test(v) ? " pc-val-muted" : "";
          tbody += '<td class="pc-val-cell' + muted + '">' + esc(v) + "</td>";
        });
        tbody += "</tr>";
      });
    });
    tbody += "</tbody>";
    tableEl.innerHTML = thead + tbody;

    // Gap check
    var gaps = Array.isArray(data.gap_check) ? data.gap_check : [];
    gapGrid.innerHTML = gaps.map(function (g) {
      var st = g.status || "not_shown";
      return '<div class="pc-gap-card"><div class="pc-gap-top"><h4>' + esc(g.label) + '</h4><span class="pc-pill ' + esc(st) + '">' + esc(statusLabel(st)) + '</span></div><p>' + esc(g.note) + "</p></div>";
    }).join("");

    // Pre-fill "Have Stockton-Hill shop this for me" summary
    if (shopSummaryEl) {
      shopSummaryEl.value = data.prefill_summary || "";
    }

    setView("results");
    resultsCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  analyzeBtn.addEventListener("click", function () {
    if (!files.length) return;
    showStatus(inputStatus, "");
    setView("loading");

    var fd = new FormData();
    fd.append("mode", "upload");
    fd.append("policy_type", lineSelect.value || "auto_detect");
    files.forEach(function (entry, idx) {
      fd.append("doc_" + idx, entry.file, entry.file.name);
      fd.append("label_" + idx, (entry.label || DEFAULT_LABELS[idx] || ("Document " + (idx + 1))).trim());
    });

    fetch("/api/policy-compare/analyze", { method: "POST", body: fd })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j || !res.j.ok) {
          setView("input");
          showStatus(inputStatus, (res.j && res.j.message) || "Could not analyze those files. Please check the file type and try again.", "error");
          return;
        }
        renderResults(res.j);
      })
      .catch(function () {
        setView("input");
        showStatus(inputStatus, "Connection hiccup while reading your documents. Please try again or call (740) 642-3333.", "error");
      });
  });

  questionsForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    showStatus(inputStatus, "");
    setView("loading");

    var fd = new FormData(questionsForm);
    fd.append("mode", "questions");

    fetch("/api/policy-compare/analyze", { method: "POST", body: fd })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j || !res.j.ok) {
          setView("input");
          showStatus(inputStatus, (res.j && res.j.message) || "Could not build your checklist. Please try again.", "error");
          return;
        }
        renderResults(res.j);
      })
      .catch(function () {
        setView("input");
        showStatus(inputStatus, "Connection hiccup. Please try again.", "error");
      });
  });

  resetBtn.addEventListener("click", function () {
    setView("input");
    inputCard.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // Phone auto-format
  var phoneInputs = root.querySelectorAll('input[type="tel"]');
  for (var p = 0; p < phoneInputs.length; p++) {
    phoneInputs[p].addEventListener("input", function (ev) {
      ev.target.value = formatPhone(ev.target.value);
    });
  }

  // Toggle pre-filled shop form
  shopToggleBtn.addEventListener("click", function () {
    shopForm.hidden = false;
    shopToggleBtn.hidden = true;
    var nameInput = shopForm.querySelector('input[name="name"]');
    if (nameInput) nameInput.focus();
  });

  function downloadPdf(base64Str, fileName) {
    var bin = atob(base64Str);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var blob = new Blob([bytes], { type: "application/pdf" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = fileName || "Stockton-Hill-Policy-Comparison.pdf";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  pdfDownloadBtn.addEventListener("click", function () {
    if (lastPdfBase64) downloadPdf(lastPdfBase64, "Stockton-Hill-Policy-Comparison.pdf");
  });

  function submitLead(formEl, intent, statusEl, onDone) {
    var btn = formEl.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    showStatus(statusEl, "Preparing your branded PDF and sending...", "info");

    var fd = new FormData(formEl);
    fd.set("intent", intent);
    fd.set("page", window.location.pathname || "/policy-compare/");
    fd.set("report_json", JSON.stringify(currentReport || {}));

    fetch("/api/policy-compare/lead", { method: "POST", body: fd })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (btn) btn.disabled = false;
        if (!res.ok || !res.j || !res.j.ok) {
          showStatus(statusEl, (res.j && res.j.message) || "Please check the required fields and try again.", "error");
          return;
        }
        if (res.j.pdf_base64) {
          lastPdfBase64 = res.j.pdf_base64;
          pdfDownloadWrap.hidden = false;
        }
        showStatus(statusEl, res.j.message || "Done! Your branded report is ready.", "ok");
        if (typeof onDone === "function") onDone(res.j);
      })
      .catch(function () {
        if (btn) btn.disabled = false;
        showStatus(statusEl, "Could not submit right now. Please try again or call (740) 642-3333.", "error");
      });
  }

  pdfForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    submitLead(pdfForm, "pdf_report", pdfStatus);
  });

  shopForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    submitLead(shopForm, "shop_quote", shopStatus);
  });
})();
