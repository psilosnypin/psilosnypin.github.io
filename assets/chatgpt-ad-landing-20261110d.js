(function () {
  var params = new URLSearchParams(window.location.search);
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (name) {
    var el = document.querySelector("#form-personal-quote input[name='" + name + "']");
    var v = params.get(name);
    if (el && v) el.value = String(v).trim().slice(0, 200);
  });

  function makeEventId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return "oaiq_" + Date.now() + "_" + Math.random().toString(36).slice(2, 12);
  }
  var eventIdInput = document.getElementById("form-personal-quote-event_id") ||
    document.querySelector("#form-personal-quote input[name='event_id']");
  var eventId = (eventIdInput && eventIdInput.value) || makeEventId();
  if (eventIdInput) eventIdInput.value = eventId;

  var fired = false;
  var origFetch = window.fetch;
  if (typeof origFetch !== "function") return;
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    var method = "GET";
    if (init && init.method) method = String(init.method).toUpperCase();
    else if (input && typeof input === "object" && input.method) method = String(input.method).toUpperCase();
    return origFetch.apply(this, arguments).then(function (res) {
      if (!fired && method === "POST" && res && res.ok && String(url).indexOf("/api/forms") !== -1) {
        fired = true;
        if (window.oaiq) {
          oaiq("measure", "lead_created", { type: "customer_action" }, { event_id: eventId });
        }
      }
      return res;
    });
  };
})();
