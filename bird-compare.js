/* The bookmark belongs to the participant and survives atlas reorganisation. */
(() => {
  "use strict";
  const byId=id=>document.getElementById(id);
  const bar=byId("markedBirdBar"), single=byId("detailDialog");
  const selectors=".tile[data-id], .exBird[data-id], .coSharedBird[data-id]";
  let marked=null, shownBird=null, restoreFocus=null;
  function decorate(node, id) {
    const on = marked !== null && Number(id) === marked.id;
    node.classList.toggle("is-bird-marked", on);
    const ids = (node.getAttribute("aria-describedby") || "").split(/\s+/).filter(id => id && id !== "markedBirdName");
    if (on) ids.push("markedBirdName");
    if (ids.length) node.setAttribute("aria-describedby", ids.join(" "));
    else node.removeAttribute("aria-describedby");
  }
  function sync() {
    for (const node of document.querySelectorAll(".is-bird-marked")) {
      if (Number(node.dataset.id) !== marked?.id) decorate(node, node.dataset.id);
    }
    if (!marked) return;
    for (const node of document.querySelectorAll('[data-id="' + marked.id + '"]')) {
      if (node.matches(selectors) && !node.classList.contains("is-bird-marked")) decorate(node, marked.id);
    }
  }
  function update() {
    const present=!!marked;
    bar.hidden=!present;
    bar.dataset.markedBirdId=present?String(marked.id):"";
    const preview = byId("markedBirdPhoto");
    preview.hidden = !present;
    if (preview.dataset.birdId !== bar.dataset.markedBirdId) {
      preview.replaceChildren(...(present ? [window.AtlasView.wing(marked)] : []));
      preview.dataset.birdId = bar.dataset.markedBirdId;
    }
    byId("markedBirdName").textContent=present ? "已标记：" + marked.name : "";
    if (shownBird) {
      const selected=shownBird.id===marked?.id;
      const button=byId("markDetailBird");
      button.title=selected ? "取消标记" : present ? "改为标记这只鸟" : "标记这只鸟";
      button.querySelector("span").textContent=selected ? "已标记" : "标记";
      button.setAttribute("aria-pressed",String(selected));
    }
  }
  function entry(source, group) {
    return {entry_source:source, entry_group_type:group?.type || "", entry_group:group?.key || ""};
  }
  function markBird(next,source,reason,origin) {
    const old=marked;
    marked=next;
    update();
    sync();
    document.dispatchEvent(new CustomEvent("atlas-mark-change",{detail:{
      action:next ? old ? "replace" : "set" : "clear",
      bird_id:next?.id??null, previous_bird_id:old?.id??null, source,reason,...origin
    }}));
  }
  function showDetail(bird,source,opener) {
    shownBird=bird;
    const fromComparison=source==="compare_detail" || source==="compare_group_bird";
    if (fromComparison || source==="marked_bird") {
      restoreFocus=opener;
    }
    byId("closeDetail").textContent=fromComparison ? "← 返回对比" : "← 返回总览";
    byId("pickMarkedPartner").hidden=fromComparison;
    update();
  }
  function afterDetailClose() {
    shownBird=null;
    const target=restoreFocus;
    restoreFocus=null;
    if (target?.isConnected) {
      target.focus({preventScroll:true});
      return true;
    }
    return false;
  }
  function connect(openBird) {
    byId("markedBirdName").onclick=()=>{if(marked)openBird(marked,"marked_bird");};
    byId("clearMarkedBird").onclick=()=>{
      markBird(null,"mark_bar","clear_button",entry("mark_bar"));
      (byId("startBirdCompare").hidden ? byId("editComparison") : byId("startBirdCompare")).focus({preventScroll:true});
    };
    byId("markDetailBird").onclick=()=>{
      if(!shownBird)return;
      const origin=entry(single.dataset.entrySource,{type:single.dataset.entryGroupType,key:single.dataset.entryGroup});
      markBird(shownBird.id===marked?.id ? null : shownBird,"bird_detail","detail_button",origin);
    };
    update();
  }
  window.AtlasBirdCompare={connect,sync,decorate,showDetail,afterDetailClose};
})();
