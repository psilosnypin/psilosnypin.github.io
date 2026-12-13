(function () {
  var params = new URLSearchParams(window.location.search);
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (name) {
    var el = document.querySelector("#form-personal-quote input[name='" + name + "']");
    var v = params.get(name);
    if (el && v) el.value = String(v).trim().slice(0, 120);
  });
})();
