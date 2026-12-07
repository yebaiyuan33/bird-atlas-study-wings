(() => {
  "use strict";

  let host;
  let bird;
  let returnTarget;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function photoCredit(record) {
    const lines = typeof record.source === "string" ? record.source.split(/\r?\n/).map((line) => line.trim()) : [];
    function sourceField(prefix) {
      return lines.find((line) => line.startsWith(prefix))?.slice(prefix.length) || "";
    }
    const originalLicense = sourceField("许可：");
    const license = record.license || (/^cc/i.test(originalLicense)
      ? originalLicense.toUpperCase().replace(/^CC-/, "CC ") : originalLicense);
    const address = record.sourceUrl || record.source?.url || lines.find((line) => /^https?:\/\//i.test(line));
    const note = record.photoNote || sourceField("说明：");
    const credit = element("p", "detail-credit");
    if (record.credit) credit.append("摄影署名：" + record.credit);
    if (license) credit.append((credit.hasChildNodes() ? " · " : "") + license);
    if (address) {
      let url;
      try { url = new URL(address); } catch { /* Omit malformed source links. */ }
      if (url && ["http:", "https:"].includes(url.protocol)) {
        const link = element("a", "", "照片来源");
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        if (credit.hasChildNodes()) credit.append(" · ");
        credit.append(link);
      }
    }
    const result = document.createDocumentFragment();
    if (credit.hasChildNodes()) result.append(credit);
    if (note) result.append(element("p", "detail-credit", "照片注记：" + note));
    return result;
  }

  function show(record) {
    bird = record;
    if (!host) return;
    host.replaceChildren();
    if (!bird) return;

    const photo = element("img");
    photo.src = bird.photo || bird.assets[1];
    photo.alt = bird.name + "的参考照片";
    const frame = element("div", "detail-photo");
    frame.append(photo);

    const content = element("div", "detail-content");
    const heading = element("h2", "detail-name", bird.name);
    heading.id = "detailName";
    const facts = element("dl", "detail-facts");
    for (const [label, value] of [["目", bird.order || bird.ord], ["科", bird.family || bird.fam], ["国家保护等级", bird.level]]) {
      const row = element("div", "details-row");
      row.append(element("dt", "", label), element("dd", "", value));
      facts.append(row);
    }
    content.append(heading, element("p", "detail-sci", bird.sci), facts);
    const description = bird.description || window.BIRD_INTROS?.[bird.id]?.zh;
    if (description) content.append(element("p", "detail-description", description));
    content.append(photoCredit(bird));
    host.append(frame, content);
  }

  function mount(target, initialBird) {
    host = typeof target === "string" ? document.querySelector(target) : target;
    const dialog = host.closest("dialog");
    dialog.dataset.experimentRecord = "";
    dialog.setAttribute("aria-labelledby", "detailName");
    const close = dialog.querySelector("#closeDetail");
    close.removeAttribute("data-i18n");
    close.textContent = "关闭";
    close.setAttribute("aria-label", "关闭物种详情");

    // The original atlas binds Left/Right to the adjacent species on this dialog.
    // The controlled detail view returns to the collection before another selection.
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    dialog.addEventListener("close", () => {
      const target = returnTarget;
      returnTarget = null;
      if (target?.isConnected && !target.disabled) target.focus({ preventScroll: true });
    });
    show(initialBird);
  }

  // A bird can occur in two habitat rows. Restore the exact button activated,
  // including keyboard activation, instead of looking it up by species ID.
  document.addEventListener("click", (event) => {
    if (document.getElementById("detailDialog")?.open) return;
    returnTarget = event.target.closest?.("button.tile[data-id], button.exBird[data-id]") || null;
  }, true);

  window.Specimen = {
    mount,
    show,
    refresh: () => show(bird),
    reset: () => show(null)
  };
})();
