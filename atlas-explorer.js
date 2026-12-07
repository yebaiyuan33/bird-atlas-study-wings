(() => {
  'use strict';
  const $=id=>document.getElementById(id), A=()=>window.AtlasAnalysis, I=window.AtlasI18n;
  const lang=()=>I.language(), tr=(zh,en)=>lang()==='en'?en:zh;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  let bridge, state={mode:'catalog'}, customScope='', allowed=new Set(), custom;
  const name=g=>g.type==='habitats'?(lang()==='en'?A().HABITATS.find(h=>h.key===g.key)?.en||g.name:g.name):g.type==='provinces'?window.ATLAS_ECOLOGY?.provinceLabels?.[g.key]?.[lang()]||g.name:g.type==='levels'?tr('国家'+g.key+'保护',g.key==='一级'?'Class I protection':'Class II protection'):I.taxon(g.name);
  const label=row=>lang()==='en'?(row.en||I.taxon(row.name)):(row.zh||row.name);
  const btn=(text,fn,cls='exButton')=>{const n=el('button',cls,text);n.type='button';n.onclick=fn;return n;};
  function scopeGroup(){
    if(['habitats','provinces','levels'].includes(state.mode)&&customScope)return A().groups(state.mode).find(g=>g.key===customScope);
    if(state.mode==='families'&&state.family)return A().groups('families').find(g=>g.key===state.family);
    if(state.mode==='families'&&state.order)return A().groups('orders').find(g=>g.key===state.order);
    return null;
  }
  function glyph(bird){
    return window.EXPERIMENT_REPRESENTATION === 'photos'
      ? window.AtlasView.photo(bird)
      : window.AtlasShapes.draw(bird, 'wings', window.AtlasView.palette(bird));
  }
  function renderCustom(){
    const previousLeft=custom.querySelector('.exGroupRail')?.scrollLeft||0;
    custom.replaceChildren();const g=scopeGroup(),groups=g?[g]:A().groups(state.mode);
    if(g){const intro=el('div','exCustomIntro');intro.append(btn(tr('← 全部分类','← All groups'),()=>{customScope='';bridge.mode(state.mode);},'exTextLink'));custom.append(intro);}
    const list=el('div',g?'exScopedFlock':'exGroupRail');list.setAttribute('aria-label',tr('分类鸟色图谱','Grouped bird atlas'));
    for(const group of groups){
      const section=el('section','exFlockGroup'),header=el('header');section.dataset.groupKey=group.key;
      section.style.setProperty('--ex-rows',Math.min(group.birds.length,6));
      header.append(btn(name(group),()=>navigate(state.mode,group.key),'exGroupName'),el('span','',group.birds.length+tr('种',' species')));section.append(header);
      const flock=el('div','exFlock'),ordered=group.birds.slice().sort((a,b)=>window.AtlasSort.compare(a,b,$('colorSort').value));
      ordered.forEach(b=>{const button=btn('',()=>bridge.open(b),'exBird');button.dataset.id=b.id;button.setAttribute('aria-label',I.birdName(b)+', '+I.taxon(b.fam));button.title=String(b.id).padStart(3,'0')+'　'+I.birdName(b)+'　'+I.taxon(b.fam);button.append(glyph(b),el('span','',I.birdName(b)));flock.append(button);});section.append(flock);list.append(section);
    }
    if(!g){
      const controls=el('nav','exRailControls'),jump=el('select'),range=el('input'),position=el('span','exRailPosition');
      controls.setAttribute('aria-label',tr('横向浏览分类','Browse groups horizontally'));
      jump.id='exGroupJump';jump.setAttribute('aria-label',tr('跳转到分类','Jump to group'));jump.append(new Option(tr('跳转到分类…','Jump to a group…'),''));
      groups.forEach(group=>jump.append(new Option(name(group)+' · '+group.birds.length,group.key)));
      const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
      jump.onchange=()=>{const target=[...list.children].find(n=>n.dataset.groupKey===jump.value);if(target)list.scrollTo({left:list.scrollLeft+target.getBoundingClientRect().left-list.getBoundingClientRect().left,behavior:motion()});};
      range.type='range';range.id='exGroupRange';range.min=0;range.max=1000;range.value=0;range.setAttribute('aria-label',tr('横向浏览位置','Horizontal browsing position'));
      range.oninput=()=>{list.scrollLeft=Number(range.value)/1000*(list.scrollWidth-list.clientWidth);};
      const previous=btn('‹',()=>list.scrollBy({left:-list.clientWidth*.85,behavior:motion()}),'exRailArrow'),next=btn('›',()=>list.scrollBy({left:list.clientWidth*.85,behavior:motion()}),'exRailArrow');
      previous.setAttribute('aria-label',tr('向前浏览','Scroll back'));next.setAttribute('aria-label',tr('向后浏览','Scroll forward'));
      controls.append(jump,previous,range,next,position);custom.append(controls);
      const sync=()=>{
        const max=Math.max(0,list.scrollWidth-list.clientWidth);range.value=max?Math.round(list.scrollLeft/max*1000):0;range.disabled=!max;
        previous.disabled=list.scrollLeft<2;next.disabled=list.scrollLeft>=max-2;
        const bounds=list.getBoundingClientRect(),visible=[...list.children].map((n,i)=>({i,r:n.getBoundingClientRect()})).filter(x=>x.r.right>bounds.left+3&&x.r.left<bounds.right-3);
        position.textContent=visible.length?(visible[0].i+1)+'–'+(visible[visible.length - 1].i+1)+' / '+groups.length:'';
      };
      list.addEventListener('scroll',sync,{passive:true});
      list.addEventListener('wheel',e=>{if(!e.shiftKey||e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;e.preventDefault();list.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1);},{passive:false});
      requestAnimationFrame(()=>{
        if(!list.isConnected||custom.hidden)return;
        const headings=[...list.children].map(section=>section.querySelector('header'));
        const headerHeight=Math.max(...headings.map(h=>h.getBoundingClientRect().height));
        headings.forEach(h=>h.style.height=headerHeight+'px');
        const headerSpace=headerHeight+Math.max(...headings.map(h=>parseFloat(getComputedStyle(h).marginBottom)||0))+2;
        const rows=Math.max(2,Math.floor((list.clientHeight-headerSpace+12)/88));
        const rowGap=Math.max(12,(list.clientHeight-headerSpace-rows*76)/Math.max(1,rows-1));list.style.setProperty('--ex-row-gap',rowGap+'px');
        [...list.children].forEach((section,i)=>section.style.setProperty('--ex-rows',Math.min(groups[i].birds.length,rows)));
        list.scrollLeft=previousLeft;sync();
      });
    }
    custom.append(list);filter(allowed);
  }
  function filter(ids){allowed=ids;custom?.querySelectorAll('.exBird').forEach(b=>{b.disabled=!ids.has(Number(b.dataset.id));b.classList.toggle('dim',b.disabled);});}
  function navigate(type,key){
    if(['habitats','provinces','levels'].includes(type)){customScope=key;bridge.mode(type,true);}
    else if(type==='orders')bridge.order(key);else if(type==='families')bridge.family(key);
  }
  function update(next) {
    state = next;
    const isCustom = ['habitats','provinces'].includes(state.mode) || (state.mode === 'levels' && Boolean(customScope));
    custom.hidden = !isCustom;
    document.querySelector('.catalog').hidden = isCustom;
    document.body.classList.toggle('exCustom',isCustom);
    $('ecologyFilters').hidden = true;
    if (isCustom) renderCustom();
  }
  window.AtlasExplorer = {
    init(callbacks){
      bridge = callbacks;
      custom = el('div','exCustomAtlas');
      custom.id = 'ecologyAtlas';
      custom.hidden = true;
      document.querySelector('.catalog').before(custom);
    },
    update, navigate, filter,
    pool(mode){
      const group = customScope && ['habitats','provinces','levels'].includes(mode) && A().groups(mode).find(g=>g.key===customScope);
      return group ? group.birds : window.ATLAS.birds;
    },
    reset(){customScope='';},
    resetScope(){customScope='';},
    isCustom(){return !custom.hidden;},
    isHidden(){return document.querySelector('.catalog').hidden;}
  };
})();
