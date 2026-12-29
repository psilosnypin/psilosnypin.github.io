(function () {
  "use strict";

  var form = document.getElementById("church-checker-form");
  var formCard = document.getElementById("cc-form-card");
  var resultsCard = document.getElementById("cc-results-card");
  if (!form || !formCard || !resultsCard) return;

  var fileInput = document.getElementById("cc-file");
  var dropzone = document.getElementById("cc-dropzone");
  var filePill = document.getElementById("cc-file-pill");
  var fileNameEl = document.getElementById("cc-file-name");
  var fileSizeEl = document.getElementById("cc-file-size");
  var fileClearBtn = document.getElementById("cc-file-clear");
  var phoneWrap = document.getElementById("cc-phone-wrap");
  var phoneInput = document.getElementById("cc-phone");
  var submitBtn = document.getElementById("cc-submit");
  var statusBox = document.getElementById("cc-form-status");
  var resetBtn = document.getElementById("cc-reset-btn");
  var sampleBanner = document.getElementById("cc-sample-banner");

  var MAX_BYTES = 10 * 1024 * 1024;
  var ALLOWED_EXT = /\.(pdf|jpe?g|png|webp)$/i;

  function formatBytes(n) {
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + " KB";
    return (n / (1024 * 1024)).toFixed(1) + " MB";
  }

  function formatPhone(val) {
    var d = String(val || "").replace(/\D/g, "").slice(0, 10);
    if (d.length <= 3) return d;
    if (d.length <= 6) return "(" + d.slice(0, 3) + ") " + d.slice(3);
    return "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6);
  }

  if (phoneInput) {
    phoneInput.addEventListener("input", function () {
      phoneInput.value = formatPhone(phoneInput.value);
    });
  }

  function updatePhoneVisibility() {
    var chosen = form.querySelector('input[name="wants_review"]:checked');
    var show = !!(chosen && chosen.value === "yes");
    if (phoneWrap) phoneWrap.hidden = !show;
    if (!show && phoneInput) phoneInput.value = "";
  }

  var radios = form.querySelectorAll('input[name="wants_review"]');
  for (var i = 0; i < radios.length; i++) {
    radios[i].addEventListener("change", updatePhoneVisibility);
  }
  updatePhoneVisibility();

  function setError(id, msg) {
    var el = document.getElementById("err-" + id);
    if (el) el.textContent = msg || "";
    var input = document.getElementById("cc-" + id);
    if (input) {
      if (msg) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  }

  function clearErrors() {
    ["church", "contact", "email", "file", "review", "agree"].forEach(function (k) {
      setError(k, "");
    });
    if (statusBox) {
      statusBox.hidden = true;
      statusBox.className = "cc-form-status";
      statusBox.textContent = "";
    }
  }

  function showStatus(kind, msg) {
    if (!statusBox) return;
    statusBox.hidden = false;
    statusBox.className = "cc-form-status " + (kind === "loading" ? "is-loading" : "is-error");
    statusBox.textContent = msg;
  }

  function updateFileUI(file) {
    if (!file) {
      if (dropzone) dropzone.classList.remove("has-file");
      if (filePill) filePill.hidden = true;
      if (fileNameEl) fileNameEl.textContent = "";
      if (fileSizeEl) fileSizeEl.textContent = "";
      return;
    }
    if (dropzone) dropzone.classList.add("has-file");
    if (fileNameEl) fileNameEl.textContent = file.name;
    if (fileSizeEl) fileSizeEl.textContent = "(" + formatBytes(file.size) + ")";
    if (filePill) filePill.hidden = false;
    setError("file", "");
  }

  if (fileInput) {
    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0];
      updateFileUI(f || null);
    });
  }

  if (fileClearBtn && fileInput) {
    fileClearBtn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      fileInput.value = "";
      updateFileUI(null);
    });
  }

  if (dropzone) {
    ["dragenter", "dragover"].forEach(function (evtName) {
      dropzone.addEventListener(evtName, function (ev) {
        ev.preventDefault();
        dropzone.classList.add("is-dragover");
      });
    });
    ["dragleave", "drop"].forEach(function (evtName) {
      dropzone.addEventListener(evtName, function (ev) {
        ev.preventDefault();
        dropzone.classList.remove("is-dragover");
      });
    });
    dropzone.addEventListener("drop", function (ev) {
      var files = ev.dataTransfer && ev.dataTransfer.files;
      if (files && files.length && fileInput) {
        try {
          var dt = new DataTransfer();
          dt.items.add(files[0]);
          fileInput.files = dt.files;
        } catch (_e) {}
        updateFileUI(files[0]);
      }
    });
  }

  function statusMeta(status) {
    var s = String(status || "").toLowerCase();
    if (s === "looks_covered" || s === "looks covered") {
      return { label: "Looks covered", cls: "cc-badge-covered", key: "covered" };
    }
    if (s === "worth_a_closer_look" || s === "worth a closer look") {
      return { label: "Worth a closer look", cls: "cc-badge-closer", key: "closer" };
    }
    return { label: "Didn't see this on your policy", cls: "cc-badge-missing", key: "missing" };
  }

  function renderResults(data, isSample) {
    var churchEl = document.getElementById("cc-res-church");
    var metaEl = document.getElementById("cc-res-meta");
    var chipsEl = document.getElementById("cc-summary-chips");
    var gridEl = document.getElementById("cc-items-grid");
    var fallbackEl = document.getElementById("cc-fallback-box");
    var fallbackTextEl = document.getElementById("cc-fallback-text");

    if (sampleBanner) sampleBanner.hidden = !isSample;
    if (churchEl) churchEl.textContent = (data.church_name || "Your Church") + " Coverage Checklist";
    if (metaEl) {
      metaEl.textContent = data.file_name
        ? "Based on " + data.file_name + " (soft review only, not a coverage confirmation)"
        : "Soft coverage checklist based on your uploaded declarations page";
    }

    var items = Array.isArray(data.items) ? data.items : [];
    var counts = { covered: 0, closer: 0, missing: 0 };

    if (gridEl) {
      gridEl.textContent = "";
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var m = statusMeta(it.status);
        counts[m.key]++;

        var card = document.createElement("article");
        card.className = "cc-item";

        var top = document.createElement("div");
        top.className = "cc-item-top";

        var h3 = document.createElement("h3");
        h3.className = "cc-item-name";
        h3.textContent = it.label || it.name || "Coverage item";

        var badge = document.createElement("span");
        badge.className = "cc-badge " + m.cls;
        badge.textContent = m.label;

        top.appendChild(h3);
        top.appendChild(badge);

        var note = document.createElement("p");
        note.className = "cc-item-note";
        note.textContent = it.note || "";

        card.appendChild(top);
        card.appendChild(note);
        gridEl.appendChild(card);
      }
    }

    if (chipsEl) {
      chipsEl.textContent = "";
      if (items.length) {
        var specs = [
          { n: counts.covered, label: "Looks covered", cls: "cc-chip-covered" },
          { n: counts.closer, label: "Worth a closer look", cls: "cc-chip-closer" },
          { n: counts.missing, label: "Not seen on page", cls: "cc-chip-missing" }
        ];
        for (var j = 0; j < specs.length; j++) {
          var sp = document.createElement("span");
          sp.className = "cc-chip " + specs[j].cls;
          sp.textContent = specs[j].n + " " + specs[j].label;
          chipsEl.appendChild(sp);
        }
      }
    }

    if (fallbackEl) {
      if (data.ai_status === "fallback" || !items.length) {
        fallbackEl.hidden = false;
        if (fallbackTextEl) {
          fallbackTextEl.textContent = data.fallback_message ||
            "We received your declarations page safely, but could not generate an automatic checklist from this file right now. Megan will review your page personally and email your checklist within one business day.";
        }
      } else {
        fallbackEl.hidden = true;
      }
    }

    formCard.hidden = true;
    resultsCard.hidden = false;
    if (!isSample) resultsCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      form.reset();
      updateFileUI(null);
      updatePhoneVisibility();
      clearErrors();
      resultsCard.hidden = true;
      formCard.hidden = false;
      formCard.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    clearErrors();

    var church = String((document.getElementById("cc-church") || {}).value || "").trim();
    var contact = String((document.getElementById("cc-contact") || {}).value || "").trim();
    var email = String((document.getElementById("cc-email") || {}).value || "").trim();
    var file = fileInput && fileInput.files && fileInput.files[0];
    var reviewChoice = form.querySelector('input[name="wants_review"]:checked');
    var agreeEl = document.getElementById("cc-agree");
    var hasErr = false;

    if (!church) { setError("church", "Please enter your church name."); hasErr = true; }
    if (!contact) { setError("contact", "Please enter your name."); hasErr = true; }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("email", "Please enter a valid email address.");
      hasErr = true;
    }
    if (!file) {
      setError("file", "Please upload your declarations page (PDF or image).");
      hasErr = true;
    } else if (!ALLOWED_EXT.test(file.name)) {
      setError("file", "Please upload a PDF, JPG, PNG, or WEBP file.");
      hasErr = true;
    } else if (file.size > MAX_BYTES) {
      setError("file", "That file is over 10 MB. Please upload a smaller PDF or photo.");
      hasErr = true;
    }
    if (!reviewChoice) {
      setError("review", "Please choose whether you would like an agent to reach out.");
      hasErr = true;
    }
    if (!agreeEl || !agreeEl.checked) {
      setError("agree", "Please check the box to continue.");
      hasErr = true;
    }

    if (hasErr) {
      showStatus("error", "Please fix the highlighted items above and try again.");
      return;
    }

    var fd = new FormData(form);
    fd.set("page", window.location.pathname || "/church-coverage-checker/");

    submitBtn.disabled = true;
    submitBtn.textContent = "Reading your declarations page...";
    showStatus("loading", "Reading your declarations page and building your 8-point checklist. This usually takes 10 to 20 seconds.");

    fetch("/api/church-coverage-check", {
      method: "POST",
      headers: { Accept: "application/json" },
      body: fd
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          return { ok: res.ok, status: res.status, body: body };
        });
      })
      .then(function (r) {
        if (!r.ok || !r.body || !r.body.ok) {
          var msg = (r.body && r.body.message) ||
            "We could not complete your check just now. Please try again, or call or text (740) 642-3333.";
          if (r.body && r.body.errors) {
            Object.keys(r.body.errors).forEach(function (k) { setError(k, r.body.errors[k]); });
          }
          showStatus("error", msg);
          return;
        }
        renderResults(r.body, false);
      })
      .catch(function () {
        showStatus("error", "Connection issue while uploading. Please try again, or call or text (740) 642-3333.");
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = "Check My Coverage";
      });
  });

  // Preview-only sample checklist renderer (active only on *.pages.dev or localhost with ?sample=1)
  var host = window.location.hostname || "";
  var isPreviewHost = host.indexOf(".pages.dev") !== -1 || host === "localhost" || host === "127.0.0.1";
  if (isPreviewHost && window.location.search.indexOf("sample=1") !== -1) {
    renderResults({
      church_name: "Grace Community Church (Sample)",
      file_name: "sample-church-declarations-2026.pdf",
      ai_status: "ok",
      items: [
        { label: "General Liability", status: "looks_covered", note: "Listed on the declarations page with per-occurrence and aggregate limits shown." },
        { label: "Property", status: "looks_covered", note: "Building and business personal property appear on the schedule." },
        { label: "Sexual Misconduct & Abuse", status: "worth_a_closer_look", note: "Mentioned briefly, though sublimits and defense terms are worth confirming. Many churches with youth programs carry this." },
        { label: "Directors & Officers (D&O)", status: "didnt_see", note: "Didn't see this listed on the pages provided. Many church boards and trustees carry D&O to help protect leadership decisions." },
        { label: "Commercial Auto (Hired & Non-Owned)", status: "worth_a_closer_look", note: "If staff or volunteers ever drive personal or rented vehicles for church errands or trips, hired and non-owned auto is worth reviewing." },
        { label: "Umbrella / Excess Liability", status: "looks_covered", note: "An umbrella limit is listed on the declarations page." },
        { label: "Daycare or Preschool", status: "didnt_see", note: "Didn't see a daycare or preschool endorsement on this page. If your church runs weekday childcare, it usually needs to be listed specifically." },
        { label: "Attached School", status: "didnt_see", note: "Didn't see an attached school listed on this page. Churches with a K-12 school or academy typically schedule it separately." }
      ]
    }, true);
  }
})();
