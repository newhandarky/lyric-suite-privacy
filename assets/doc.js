/* 文件頁共用：套用首頁選的配色、語言切換、目錄。放在 <head> 載入，先套配色避免閃一下。 */
(function(){
 var root=document.documentElement,PALS=['orig','washi','moss','amber','moon','marker','deepsea','bauhaus','slate','wine','mint'];
 var get=function(k){try{return localStorage.getItem(k)}catch(e){return null}},put=function(k,v){try{localStorage.setItem(k,v)}catch(e){}};
 var qs=new URLSearchParams(location.search),dark=matchMedia('(prefers-color-scheme: dark)');
 // 配色：和首頁共用同一組設定（首頁的配色切換器寫入 sb-pal2／sb-mode）
 var pal=qs.get('p')||get('sb-pal2')||'bauhaus',mode=qs.get('m')||get('sb-mode')||'auto';
 if(PALS.indexOf(pal)<0)pal='bauhaus';
 function applyPal(){root.dataset.palette=pal;root.dataset.mode=mode==='auto'?(dark.matches?'dark':'light'):mode}
 applyPal();dark.addEventListener('change',function(){if(mode==='auto')applyPal()});
 root.classList.add('js');
 // 語言：網址 #en／#ja 開頭顯示英文／日文；否則用上次的選擇，預設中文
 var LANGS={zh:'zh-Hant',en:'en',ja:'ja'};
 function pick(){var m=/^(zh|en|ja)(?:-|$)/.exec(location.hash.slice(1));if(m)return m[1];var s=get('doc-lang');return Object.hasOwn(LANGS,s)?s:'zh'}
 function setLang(l){root.dataset.lang=l;root.lang=LANGS[l];put('doc-lang',l);
  var title=document.querySelector('article[data-l="'+l+'"] h1');
  if(title)document.title=title.textContent+' · LyriLayer';
  document.querySelectorAll('.langsw button').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.set===l))});
  document.querySelectorAll('[data-site-route]').forEach(function(a){a.hash=l})}
 setLang(pick());
 addEventListener('hashchange',function(){
  var lang=pick(),changed=lang!==root.dataset.lang;
  setLang(lang);
  var target=document.getElementById(location.hash.slice(1));
  if(changed&&target)target.scrollIntoView({behavior:'instant'});
 });

 function setupDocumentScroll() {
   const header = document.querySelector('.topbar');
   const outlines = new Map();
   for (const article of document.querySelectorAll('main > article[data-l]')) {
     const sections = [...article.querySelectorAll('.toc a[href^="#"]')].map(link => ({
       link,
       section: document.getElementById(link.hash.slice(1)),
     })).filter(entry => entry.section);
     if (sections.length) outlines.set(article.dataset.l, sections);
   }
   if (!outlines.size || !header) return;

   const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
   let activeLink;
   let frame = 0;
   function update() {
     frame = 0;
     const scrollEnd = Math.max(0, root.scrollHeight - root.clientHeight);
     const atEnd = scrollEnd > 0 && Math.ceil(scrollY) >= scrollEnd;
     const sections = outlines.get(root.dataset.lang) ?? [];
     const anchorInset = sections.length ? parseFloat(getComputedStyle(sections[0].section).scrollMarginTop) : 0;
     const readingLine = Math.max(header.getBoundingClientRect().bottom + 56, anchorInset + 2);
     let currentLink;
     for (const { section, link } of sections) {
       if (!atEnd && section.getBoundingClientRect().top > readingLine) break;
       currentLink = link;
     }
     if (!reducedMotion.matches) {
       const progress = scrollEnd ? Math.min(1, Math.max(0, scrollY / scrollEnd)) : 0;
       header.style.setProperty('--doc-progress', progress);
     }
     if (currentLink === activeLink) return;
     activeLink?.removeAttribute('aria-current');
     currentLink?.setAttribute('aria-current', 'location');
     activeLink = currentLink;
   }

   function schedule() {
     if (!frame) frame = requestAnimationFrame(update);
   }
   header.classList.add('doc-progress');
   addEventListener('scroll', schedule, { passive: true });
   addEventListener('resize', schedule);
   addEventListener('hashchange', schedule);
   reducedMotion.addEventListener('change', schedule);
   new MutationObserver(schedule).observe(root, { attributeFilter: ['data-lang'] });
   if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
   schedule();

   if (!('IntersectionObserver' in window)) return;
   function finishEntrance(event) {
     if (event.animationName === 'doc-enter') event.target.classList.remove('doc-enter');
   }
   document.addEventListener('animationend', finishEntrance);
   document.addEventListener('animationcancel', finishEntrance);

   const reveal = new IntersectionObserver(entries => {
     for (const entry of entries) {
       if (!entry.isIntersecting) continue;
       const element = entry.target;
       reveal.unobserve(element);
       if (!reducedMotion.matches && !element.contains(document.activeElement)) {
         element.classList.add('doc-enter');
       }
     }
   }, { rootMargin: '0px 0px -24px 0px' });
   const blocks = document.querySelectorAll(
     '.doc .sec > :is(h2, .card, .cards, .datacards, .keypoints, .flow, .callout), .doc .sec :is(.shot, .guide-timing)'
   );
   for (const block of blocks) {
     const rect = block.getBoundingClientRect();
     if (rect.height && rect.bottom > 0 && rect.top < innerHeight) continue;
     reveal.observe(block);
   }
 }

 document.addEventListener('DOMContentLoaded',function(){
  setLang(root.dataset.lang);
  document.querySelectorAll('.langsw button').forEach(function(b){b.addEventListener('click',function(){
   setLang(b.dataset.set);history.replaceState(null,'',location.pathname+location.search+'#'+b.dataset.set);scrollTo({top:0,behavior:'instant'})})});
  // 目錄：寬螢幕一直展開；手機上點了就收起
  var wide=matchMedia('(min-width:1000px)'),tocs=document.querySelectorAll('.toc details');
  function openToc(){tocs.forEach(function(d){if(wide.matches)d.open=true})}
  openToc();wide.addEventListener('change',openToc);
  document.querySelectorAll('.toc a').forEach(function(a){a.addEventListener('click',function(){if(!wide.matches)a.closest('details').open=false})});
  setupDocumentScroll();
 });
})();
/* 指令框的複製按鈕 */
document.addEventListener('DOMContentLoaded',function(){
 document.querySelectorAll('.cmd').forEach(function(box){var b=box.querySelector('button'),code=box.querySelector('code');if(!b||!code)return;
  var label=b.textContent;b.addEventListener('click',function(){
   var done=function(){b.textContent=b.dataset.done||'✓';setTimeout(function(){b.textContent=label},1600)};
   if(navigator.clipboard)navigator.clipboard.writeText(code.textContent).then(done,function(){});})});
});
