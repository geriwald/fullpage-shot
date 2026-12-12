document.getElementById("message").textContent =
  new URLSearchParams(location.search).get("m") || "Unknown error.";
setTimeout(() => window.close(), 6000);
