(() => {
  "use strict";
  const main = document.querySelector("main");
  const state = document.getElementById("preparation");
  const retry = document.getElementById("retryPreparation");
  retry.addEventListener("click", () => location.reload());

  async function prepare() {
    const birds = window.ATLAS?.birds;
    const thumbs = window.ATLAS_THUMBNAILS;
    const tiles = [...document.querySelectorAll("#grid .tile[data-id]")];
    if (!Array.isArray(birds) || birds.length !== 394 || tiles.length !== birds.length || !thumbs) {
      throw new Error("Incomplete atlas");
    }
    const mode = window.EXPERIMENT_REPRESENTATION;
    if (mode !== document.getElementById("grid").dataset.display) throw new Error("Invalid initial view");
    const visible = new Map(tiles.map(tile => [Number(tile.dataset.id), tile.querySelector("img.birdPhoto")]));
    if (visible.size !== birds.length) throw new Error("Duplicate atlas IDs");

    // Warm the same complete image set in both conditions. For photos, decode
    // the actual gallery elements so the opening screen can paint immediately.
    const images = birds.map(bird => {
      const url = thumbs[bird.id];
      if (!visible.has(bird.id) || typeof url !== "string" || !url.startsWith("data:image/jpeg;base64,")) {
        throw new Error("Missing thumbnail " + bird.id);
      }
      if (mode === "photos") {
        const image = visible.get(bird.id);
        if (!image || image.getAttribute("src") !== url) throw new Error("Unexpected gallery photo");
        return image;
      }
      const image = new Image();
      image.src = url;
      return image;
    });
    await Promise.all(images.map(image => image.decode()));
    if (images.some(image => !image.naturalWidth)) throw new Error("Undecoded thumbnail");
    document.body.classList.remove("preparing");
    state.hidden = true;
    main.inert = false;
    main.removeAttribute("aria-busy");
    document.dispatchEvent(new Event("atlasready"));
  }

  prepare().catch(() => {
    document.getElementById("preparationMessage").textContent = "鸟类图鉴未能加载，请重试。";
    retry.hidden = false;
  });
})();
