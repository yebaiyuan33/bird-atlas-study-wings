(() => {
  "use strict";
  const main = document.querySelector("main");
  const state = document.getElementById("preparation");
  const retry = document.getElementById("retryPreparation");
  retry.addEventListener("click", () => {
    const url = new URL(location.href);
    url.searchParams.set("reload", String(Date.now()));
    location.replace(url.href);
  });

  function waitForPhoto(image, bird) {
    const original = new URL(bird.photo || bird.assets[1], document.baseURI);
    return new Promise((resolve, reject) => {
      let retried = false;
      function finish(error) {
        image.removeEventListener("load", check);
        image.removeEventListener("error", scheduleCheck);
        if (error) reject(error);
        else resolve();
      }
      function check() {
        if (!image.complete) return;
        if (image.naturalWidth > 0) {
          finish();
          return;
        }
        if (image.src !== original.href) {
          image.src = original.href;
        } else if (!retried) {
          retried = true;
          original.searchParams.set("retry", String(Date.now()));
          image.src = original.href;
        } else {
          const error = new Error("Photo unavailable: " + bird.id);
          error.birdName = bird.name;
          finish(error);
        }
      }
      function scheduleCheck() {
        // Allow the card's thumbnail error handler to select the reference
        // JPEG before deciding whether that replacement also needs a retry.
        setTimeout(check, 0);
      }
      image.addEventListener("load", check);
      image.addEventListener("error", scheduleCheck);
      check();
    });
  }

  async function prepare() {
    const birds = window.ATLAS && window.ATLAS.birds;
    const mode = window.EXPERIMENT_REPRESENTATION;
    const grid = document.getElementById("grid");
    const tiles = new Map(Array.from(grid.querySelectorAll(".tile[data-id]"), tile => [Number(tile.dataset.id), tile]));
    if (!window.atlasInitialized || !Array.isArray(birds) || birds.length !== 394 || tiles.size !== birds.length || grid.dataset.display !== mode) {
      throw new Error("Incomplete opening view");
    }
    const photos = [];
    for (const bird of birds) {
      const tile = tiles.get(bird.id);
      const card = tile && tile.querySelector(mode === "photos" ? "img.birdPhoto" : "svg.wingGlyph path");
      if (!card) throw new Error("Missing representation: " + bird.id);
      if (mode === "photos") photos.push(waitForPhoto(card, bird));
    }
    // The first interaction starts with every assigned representation visible.
    // SVG wings have no image dependency. Loaded JPEGs need no separate decode request.
    await Promise.all(photos);
    document.body.classList.remove("preparing");
    state.hidden = true;
    main.inert = false;
    main.removeAttribute("inert");
    main.removeAttribute("aria-busy");
    document.dispatchEvent(new Event("atlasready"));
  }

  prepare().catch(error => {
    console.error("Atlas startup:", error);
    document.getElementById("preparationMessage").textContent = error.birdName
      ? "未能读取“" + error.birdName + "”的参考照片，请重新加载。"
      : "鸟类资料未能初始化，请重新加载（E01）。";
    retry.hidden = false;
  });
})();
