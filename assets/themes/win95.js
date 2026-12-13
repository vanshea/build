/* Win95 progressive chrome. No content is removed; leaving the theme restores the DOM. */
(() => {
  'use strict';
  const root = document.documentElement;
  const source = new URL(document.currentScript.src);
  const icon = name => new URL(`win95-icons/${name}.svg`, source).href;
  const mobile = matchMedia('(max-width:1023px)');
  let cleanup = null;
  const image = name => {
    const img = document.createElement('img');
    img.src = icon(name); img.alt = ''; img.width = 24; img.height = 24;
    return img;
  };
  const activate = () => {
    const restores = [];
    const main = document.querySelector('main');
    if (!main) return () => {};
    const candidates = [...main.querySelectorAll(':scope > section,:scope > header,:scope > .access-panel,:scope > .ws-demo-intro,:scope > .aide-idea-browser')];
    const windows = candidates.length ? candidates : [main];
    for (const window of windows) {
      const isIdeaBrowser = window.matches('.aide-idea-browser');
      const heading = isIdeaBrowser ? null : window.querySelector('h1,h2,h3');
      const title = heading?.textContent.trim() || window.getAttribute('aria-label') || (isIdeaBrowser ? 'AI Design projects' : 'Explore');
      const chrome = document.createElement('div'); chrome.className = 'w95-titlebar';
      chrome.append(image(window.id === 'work' ? 'folder' : 'document'));
      const label = document.createElement('div'); label.className = 'w95-title';
      let marker = null;
      // Retain the actual H2 and its ID in the title bar, so the outline stays intact.
      if (heading?.tagName === 'H2') {
        marker = document.createComment('Win95 heading position');
        heading.before(marker); label.append(heading);
      } else {
        label.textContent = heading?.tagName === 'H1' ? 'Van Shea Creative' : title;
        label.setAttribute('aria-hidden', 'true');
      }
      chrome.append(label);
      const controls = document.createElement('div'); controls.className = 'w95-caption-buttons'; controls.setAttribute('aria-hidden','true');
      for (const name of ['minimize','maximize','close']) { const glyph = document.createElement('span'); glyph.append(image(name)); controls.append(glyph); }
      chrome.append(controls); window.prepend(chrome); window.classList.add('w95-window');
      restores.push(() => { if (marker) marker.replaceWith(heading); chrome.remove(); window.classList.remove('w95-window'); });
    }
    // Status is decoration, never a fake interactive menu or live announcement.
    const status = document.createElement('div'); status.className='w95-status'; status.textContent='Van Shea Creative · Ready'; status.setAttribute('aria-hidden','true');
    windows.at(-1).append(status); restores.push(() => status.remove());

    const bar = document.createElement('div'); bar.className='w95-taskbar';
    const start = document.createElement('button'); start.type='button'; start.className='w95-start'; start.append(image('vsc'),document.createTextNode('Start')); start.setAttribute('aria-expanded','false'); start.setAttribute('aria-controls','w95-start-menu'); start.setAttribute('aria-haspopup','dialog');
    const clock = document.createElement('time'); clock.className='w95-clock'; clock.setAttribute('aria-hidden','true');
    bar.append(start,clock);
    const panel=document.createElement('div'); panel.id='w95-start-menu'; panel.className='w95-start-panel'; panel.hidden=true; panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true'); panel.setAttribute('aria-label','Start navigation');
    const banner=document.createElement('div'); banner.className='w95-start-banner'; banner.textContent='Van Shea Creative'; banner.setAttribute('aria-hidden','true');
    const nav=document.createElement('nav'); nav.className='w95-start-nav'; nav.setAttribute('aria-label','Start menu navigation');
    const original=document.querySelector('.home-nav, .site-header nav');
    const destinations=[['Home','/','computer'],['Work','/work/','folder'],['Case Studies','/work/case-studies/','document'],['AI Design','/aidesign/index.html','globe'],['Experience','/experience.html','document'],['Blog','https://www.vanshea.com/blog/','globe']];
    for (const [name,fallback,glyph] of destinations) {
      const found=[...(original?.querySelectorAll('a') || [])].find(a => a.textContent.trim().toLowerCase() === name.toLowerCase());
      const a=document.createElement('a'); a.href=found?.getAttribute('href') || fallback; a.append(image(glyph),document.createTextNode(name));
      if (found?.getAttribute('aria-current')) a.setAttribute('aria-current',found.getAttribute('aria-current'));
      nav.append(a);
    }
    const close=document.createElement('button'); close.type='button'; close.textContent='Close menu'; nav.append(close);
    panel.append(banner,nav);
    const scrim=document.createElement('div'); scrim.className='w95-scrim'; scrim.hidden=true; scrim.setAttribute('aria-hidden','true');
    document.body.append(scrim,panel,bar);
    const closeMenu=(restore=true) => { if(panel.hidden)return; panel.hidden=true; scrim.hidden=true; start.setAttribute('aria-expanded','false'); if(restore)start.focus({preventScroll:true}); };
    start.addEventListener('click',()=>{
      if (!panel.hidden) { closeMenu(); return; }
      panel.hidden=false; scrim.hidden=false; start.setAttribute('aria-expanded','true'); nav.querySelector('a').focus({preventScroll:true});
    });
    close.addEventListener('click',()=>closeMenu()); scrim.addEventListener('click',()=>closeMenu());
    nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu(false);});
    const keydown=e=>{
      if(panel.hidden)return;
      if(e.key==='Escape'){e.preventDefault();closeMenu();}
      if(e.key==='Tab'){
        const items=[...nav.querySelectorAll('a,button')]; const first=items[0],last=items.at(-1);
        if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
      }
    };
    const constrainFocus=e=>{if(!panel.hidden&&!panel.contains(e.target)&&e.target!==start)nav.querySelector('a').focus();};
    document.addEventListener('keydown',keydown); document.addEventListener('focusin',constrainFocus);
    const resize=()=>closeMenu(false); mobile.addEventListener('change',resize);
    const tick=()=>{const now=new Date();clock.textContent=now.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});clock.dateTime=now.toISOString();};
    tick(); const timer=setInterval(tick,30000);
    return () => {
      const hadFocus=panel.contains(document.activeElement)||bar.contains(document.activeElement);
      closeMenu(false); clearInterval(timer); document.removeEventListener('keydown',keydown); document.removeEventListener('focusin',constrainFocus); mobile.removeEventListener('change',resize);
      bar.remove();panel.remove();scrim.remove();restores.reverse().forEach(fn=>fn());
      if(hadFocus)document.querySelector('input[name="color-theme"]:checked')?.focus();
    };
  };
  const sync=()=>{
    if(root.dataset.theme==='theme2'&&!cleanup){
      // Only the primary UI face is preloaded, and only when this theme is selected.
      if(!document.getElementById('w95-font-preload')){
        const link=document.createElement('link');link.id='w95-font-preload';link.rel='preload';link.as='font';link.type='font/woff2';link.crossOrigin='anonymous';link.href=new URL('../fonts/w95fa.woff2',source).href;document.head.append(link);
      }
      cleanup=activate();
    } else if(root.dataset.theme!=='theme2'&&cleanup){cleanup();cleanup=null;}
  };
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-theme']});
  sync();
})();
