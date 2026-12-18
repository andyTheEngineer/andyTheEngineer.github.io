(function () {
  var cfg = window.FROSTVEIL_SITE || {};

  document.querySelectorAll("[data-cfg]").forEach(function (el) {
    var v = cfg[el.getAttribute("data-cfg")];
    if (v) el.textContent = v;
  });
  document.querySelectorAll("[data-cfg-row]").forEach(function (el) {
    if (!cfg[el.getAttribute("data-cfg-row")]) el.hidden = true;
  });

  document.querySelectorAll("[data-cfg-href]").forEach(function (el) {
    var key = el.getAttribute("data-cfg-href");
    var v = cfg[key];
    if (el.hidden) return;
    if (v) {
      el.href = key === "supportEmail" ? "mailto:" + v : v;
      if (key !== "supportEmail") { el.target = "_blank"; el.rel = "noopener"; }
    } else {
      el.replaceWith(document.createTextNode(el.textContent));
    }
  });

  var form = document.getElementById("buy-form");
  if (!form) return;

  if (!cfg.salesOpen) return;

  var paused = document.getElementById("buy-paused");
  if (paused) paused.hidden = true;
  form.hidden = false;

  var notice = document.getElementById("buy-notice");
  var discord = document.getElementById("discord-id");
  var agree = document.getElementById("agree");

  function say(msg, isError) {
    notice.textContent = msg;
    notice.classList.toggle("error", !!isError);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    if (!agree.checked) {
      say("You need to accept the licence, refund and privacy terms first.", true);
      return;
    }
    say("Opening checkout…");

    location.href = "/checkout?discord_id=" + encodeURIComponent(discord.value.trim());
  });
})();
