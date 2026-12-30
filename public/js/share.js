(() => {
  const query = new URLSearchParams(location.search);
  // Immediately remove shared content from visible browser history.
  try { history.replaceState(null, "", location.pathname); } catch {}
  const sanitize = (value) => String(value || "").slice(0, 1500);
  const body = ["title","text","url"].map(key => sanitize(query.get(key))).filter(Boolean).join("\n");
  if (!body) return;
  document.getElementById("share-preview").textContent = body;
  const link = document.getElementById("share-email");
  link.href = "mailto:digiriseindia@gmail.com?subject=" + encodeURIComponent("Shared via DigiRise") + "&body=" + encodeURIComponent(body);
  link.hidden = false;
})();
