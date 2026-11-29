(() => {
  const boot = () => {
    const body = document.body;
    if (!body || body.dataset.copyComputerDesktop !== "true") return;
    const nav = document.querySelector("#menuPanel .menu");
    if (!nav || nav.dataset.desktopLauncherReady === "true") return;
    nav.dataset.desktopLauncherReady = "true";

    const groups = [...document.querySelectorAll("#menuPanel .cc-tool-group")];
    groups.forEach(group => {
      group.querySelectorAll(".cc-tool-card").forEach(card => {
        const title = card.querySelector("strong")?.textContent?.trim() || "Tool";
        const icon = card.querySelector(".cc-tool-icon")?.textContent?.trim() || "✦";
        const link = document.createElement("a");
        link.className = "module desktop-tool-module";
        link.href = card.getAttribute("href") || "#";
        link.setAttribute("aria-label", title);
        const symbol = document.createElement("div");
        symbol.className = "symbol";
        symbol.setAttribute("aria-hidden", "true");
        symbol.textContent = icon;
        const heading = document.createElement("h2");
        heading.textContent = title;
        link.append(symbol, heading);
        nav.appendChild(link);
      });
      group.hidden = true;
    });

    const techZone = document.getElementById("techZone");
    if (techZone) {
      techZone.hidden = true;
      const link = document.createElement("a");
      link.className = "module desktop-tool-module";
      link.href = "#techZone";
      link.setAttribute("aria-label", "Tech Zone");
      const symbol = document.createElement("div");
      symbol.className = "symbol";
      symbol.textContent = "🎓";
      const heading = document.createElement("h2");
      heading.textContent = "Tech Zone";
      link.append(symbol, heading);
      link.addEventListener("click", event => {
        event.preventDefault();
        nav.hidden = true;
        techZone.hidden = false;
        techZone.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      nav.appendChild(link);

      const back = document.createElement("button");
      back.type = "button";
      back.className = "cc-desktop-back";
      back.textContent = "← Kembali ke Menu Utama";
      back.addEventListener("click", () => {
        techZone.hidden = true;
        nav.hidden = false;
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      techZone.insertBefore(back, techZone.firstChild);
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
