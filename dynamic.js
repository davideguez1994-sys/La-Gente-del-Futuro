(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bgVideo = document.querySelector("[data-bg-video]");
  if (bgVideo) {
    bgVideo.muted = true;
    const startBackgroundVideo = () => { const playback = bgVideo.play(); if (playback && playback.catch) playback.catch(() => {}); };
    if (bgVideo.readyState >= 2) startBackgroundVideo();
    else bgVideo.addEventListener("canplay", startBackgroundVideo, { once: true });
    document.addEventListener("visibilitychange", () => { if (!document.hidden && bgVideo.paused) startBackgroundVideo(); });
  }
  const hero = document.querySelector('.hero');
  if (!hero) return;

  // Línea de lectura global y porcentaje de avance.
  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<span></span>';
  document.body.append(progress);
  const progressBar = progress.firstElementChild;
  let scrollQueued = false;
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progressBar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    scrollQueued = false;
  };
  addEventListener('scroll', () => {
    if (!scrollQueued) { requestAnimationFrame(updateProgress); scrollQueued = true; }
  }, { passive: true });
  updateProgress();

  // Partículas conectadas, dibujadas en canvas para evitar decenas de nodos DOM.
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-particles';
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d', { alpha: true });
  let width = 0, height = 0, frame = 0, visible = true;
  const pointer = { x: -1000, y: -1000 };
  const points = [];
  const resize = () => {
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    width = rect.width; height = rect.height;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(52, Math.max(24, Math.floor(width * height / 26000)));
    points.length = 0;
    for (let i = 0; i < count; i++) points.push({ x: Math.random()*width, y: Math.random()*height, vx:(Math.random()-.5)*.22, vy:(Math.random()-.5)*.22, r:Math.random()*1.4+.5 });
    if (reduced) draw(false);
  };
  const draw = (animate = true) => {
    if (!ctx || !visible || document.hidden) { frame = 0; return; }
    ctx.clearRect(0, 0, width, height);
    for (let i=0;i<points.length;i++) {
      const p=points[i];
      if (animate && !reduced) { p.x+=p.vx; p.y+=p.vy; if(p.x<0||p.x>width)p.vx*=-1; if(p.y<0||p.y>height)p.vy*=-1; }
      const dx=p.x-pointer.x,dy=p.y-pointer.y,dist=Math.hypot(dx,dy);
      if (dist<125 && dist>0 && !reduced) { p.x+=dx/dist*.45; p.y+=dy/dist*.45; }
      ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=i%5===0?'rgba(57,255,136,.68)':'rgba(113,158,229,.45)';ctx.fill();
      for(let j=i+1;j<points.length;j++){const q=points[j],d=Math.hypot(p.x-q.x,p.y-q.y);if(d<105){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=`rgba(89,143,204,${(1-d/105)*.14})`;ctx.lineWidth=.7;ctx.stroke()}}
    }
    if (animate && !reduced) frame=requestAnimationFrame(()=>draw(true)); else frame=0;
  };
  const canvasObserver = new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; if(visible&&!frame&&!reduced)draw(true); }, { threshold: 0 });
  canvasObserver.observe(hero);
  addEventListener('resize', resize, { passive:true });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible&&!frame&&!reduced)draw(true)});
  hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top;hero.style.setProperty('--pointer-x',`${pointer.x}px`);hero.style.setProperty('--pointer-y',`${pointer.y}px`);if(!reduced){const visual=hero.querySelector('.hero-visual');if(visual){const x=(pointer.x/width-.5)*12,y=(pointer.y/height-.5)*10;visual.style.translate=`${x}px ${y}px`}}});
  hero.addEventListener('pointerleave',()=>{pointer.x=-1000;pointer.y=-1000;const visual=hero.querySelector('.hero-visual');if(visual)visual.style.translate='0 0'});
  resize(); if(!reduced)draw(true);

  // Reflejo y ligera inclinación según la posición del puntero.
  document.querySelectorAll('.service-card,.content-card,.pillar').forEach(card=>{
    card.addEventListener('pointermove',e=>{const r=card.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;card.style.setProperty('--spot-x',`${x}px`);card.style.setProperty('--spot-y',`${y}px`);if(!reduced&&card.matches('.service-card')){const rx=((y/r.height)-.5)*-2.2,ry=((x/r.width)-.5)*2.2;card.style.transform=`translateY(-3px) perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`}});
    card.addEventListener('pointerleave',()=>{if(card.matches('.service-card'))card.style.transform=''});
  });

  // Señala la sección visible en la navegación fija.
  const sections=[...document.querySelectorAll('main section[id]')];
  const links=[...document.querySelectorAll('.nav a[href^="#"]')];
  const activeObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){links.forEach(link=>link.classList.toggle('current',link.hash===`#${entry.target.id}`))}}),{rootMargin:'-30% 0px -60% 0px'});
  sections.forEach(section=>activeObserver.observe(section));

  // Narrativa por escenas: el panel fijo acompaña cada bloque de lectura.
  const story=document.querySelector('.story-art');
  const storySteps=[...document.querySelectorAll('.story-step')];
  if(story&&storySteps.length){
    const labels=['ORIGEN','VOCES','LEGADO'];
    const storyObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      const index=storySteps.indexOf(entry.target);
      storySteps.forEach((step,i)=>step.classList.toggle('is-active',i===index));
      story.dataset.scene=String(index);
      document.querySelector('.story-current-label').textContent=labels[index];
      story.querySelector('.story-progress span').style.transform=`scaleX(${(index+1)/storySteps.length})`;
    }),{rootMargin:'-38% 0px -38% 0px',threshold:0});
    storySteps.forEach(step=>storyObserver.observe(step));
  }

  // Apariciones escalonadas para que los grupos entren con ritmo.
  document.querySelectorAll('.pillars,.service-grid,.content-grid').forEach(group=>[...group.children].forEach((item,i)=>item.style.transitionDelay=`${Math.min(i*90,360)}ms`));
})();
(() => {
  const track = document.querySelector("#stories-track");
  if (!track) return;
  const previous = document.querySelector("[data-stories-prev]");
  const next = document.querySelector("[data-stories-next]");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cards = () => [...track.querySelectorAll(".content-card:not(.hidden)")];
  const move = (direction) => {
    const first = cards()[0];
    if (!first) return;
    const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
    const end = track.scrollWidth - track.clientWidth;
    const atEnd = track.scrollLeft >= end - 8;
    const target = direction > 0 && atEnd ? 0 : direction < 0 && track.scrollLeft <= 8 ? end : track.scrollLeft + direction * (first.getBoundingClientRect().width + gap);
    track.scrollTo({ left: Math.max(0, target), behavior: reducedMotion ? "auto" : "smooth" });
  };
  previous?.addEventListener("click", () => move(-1));
  next?.addEventListener("click", () => move(1));
  track.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") { event.preventDefault(); move(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); move(-1); }
  });
  document.addEventListener("stories:filtered", () => track.scrollTo({ left: 0, behavior: reducedMotion ? "auto" : "smooth" }));
  let paused = false;
  track.addEventListener("pointerenter", () => { paused = true; });
  track.addEventListener("pointerleave", () => { paused = track.contains(document.activeElement); });
  track.addEventListener("focusin", () => { paused = true; });
  track.addEventListener("focusout", () => { requestAnimationFrame(() => { paused = track.contains(document.activeElement); }); });
  if (!reducedMotion) window.setInterval(() => {
  const track = document.querySelector("#stories-track");
  if (!track) return;
  const previous = document.querySelector("[data-stories-prev]");
  const next = document.querySelector("[data-stories-next]");
  const controls = document.querySelector(".stories-controls");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const originals = () => [...track.querySelectorAll(".content-card:not([data-carousel-copy])")];
  const visibleOriginals = () => originals().filter(card => !card.classList.contains("hidden"));
  const gapSize = () => parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
  const loopWidth = () => {
    const cards = visibleOriginals();
    if (cards.length < 2) return 0;
    const first = cards[0], last = cards[cards.length - 1];
    return last.offsetLeft - first.offsetLeft + last.offsetWidth + gapSize();
  };
  const copies = document.createDocumentFragment();
  originals().forEach(card => {
    const copy = card.cloneNode(true);
    copy.dataset.carouselCopy = "true";
    copy.setAttribute("aria-hidden", "true");
    copy.setAttribute("inert", "");
    copy.classList.add("visible");
    copies.appendChild(copy);
  });
  track.appendChild(copies);
  let hovering = false, focused = false, dragging = false, resumeAt = 0;
  const paused = () => hovering || focused || dragging || performance.now() < resumeAt || document.hidden || reduceMotion.matches;
  const step = direction => {
    const width = loopWidth();
    const card = visibleOriginals()[0];
    if (!card) return;
    resumeAt = performance.now() + 2600;
    const distance = card.getBoundingClientRect().width + gapSize();
    if (direction < 0 && track.scrollLeft < 8 && width) track.scrollLeft = width;
    track.scrollBy({ left: direction * distance, behavior: reduceMotion.matches ? "auto" : "smooth" });
  };
  previous?.addEventListener("click", () => step(-1));
  next?.addEventListener("click", () => step(1));
  track.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
  });
  track.addEventListener("pointerenter", () => { hovering = true; });
  track.addEventListener("pointerleave", () => { hovering = false; });
  controls?.addEventListener("pointerenter", () => { hovering = true; });
  controls?.addEventListener("pointerleave", () => { hovering = false; });
  track.addEventListener("focusin", () => { focused = true; });
  track.addEventListener("focusout", () => requestAnimationFrame(() => {
  const track = document.querySelector("#stories-track");
  if (!track) return;
  const previous = document.querySelector("[data-stories-prev]");
  const next = document.querySelector("[data-stories-next]");
  const controls = document.querySelector(".stories-controls");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const originals = () => [...track.querySelectorAll(".content-card:not([data-carousel-copy])")];
  const visibleOriginals = () => originals().filter(card => !card.classList.contains("hidden"));
  const gapSize = () => parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 0;
  const loopWidth = () => {
    const cards = visibleOriginals();
    if (cards.length < 2) return 0;
    const first = cards[0], last = cards[cards.length - 1];
    return last.offsetLeft - first.offsetLeft + last.offsetWidth + gapSize();
  };
  const copies = document.createDocumentFragment();
  originals().forEach(card => {
    const copy = card.cloneNode(true);
    copy.dataset.carouselCopy = "true";
    copy.setAttribute("aria-hidden", "true");
    copy.setAttribute("inert", "");
    copy.classList.add("visible");
    copies.appendChild(copy);
  });
  track.appendChild(copies);
  let hovering = false, focused = false, dragging = false, resumeAt = 0, animationRunning = false;
  const paused = () => hovering || focused || dragging || performance.now() < resumeAt || document.hidden || reduceMotion.matches;
  const step = direction => {
    const width = loopWidth();
    const card = visibleOriginals()[0];
    if (!card) return;
    resumeAt = performance.now() + 2600;
    const distance = card.getBoundingClientRect().width + gapSize();
    if (direction < 0 && track.scrollLeft < 8 && width) track.scrollLeft = width;
    track.scrollBy({ left: direction * distance, behavior: reduceMotion.matches ? "auto" : "smooth" });
  };
  previous?.addEventListener("click", () => step(-1));
  next?.addEventListener("click", () => step(1));
  track.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
  });
  track.addEventListener("pointerenter", () => { hovering = true; });
  track.addEventListener("pointerleave", () => { hovering = false; });
  controls?.addEventListener("pointerenter", () => { hovering = true; });
  controls?.addEventListener("pointerleave", () => { hovering = false; });
  track.addEventListener("focusin", () => { focused = true; });
  track.addEventListener("focusout", () => requestAnimationFrame(() => { focused = track.contains(document.activeElement); }));
  let dragX = 0, dragScroll = 0;
  track.addEventListener("pointerdown", event => {
    if (event.pointerType !== "mouse" || event.button !== 0 || event.target.closest("a,button")) return;
    dragging = true; dragX = event.clientX; dragScroll = track.scrollLeft; track.classList.add("is-dragging");
  });
  window.addEventListener("pointermove", event => {
    if (!dragging) return;
    track.scrollLeft = dragScroll - (event.clientX - dragX);
    if (Math.abs(event.clientX - dragX) > 4) event.preventDefault();
  }, { passive: false });
  window.addEventListener("pointerup", () => { dragging = false; track.classList.remove("is-dragging"); });
  document.addEventListener("stories:filtered", () => { track.scrollLeft = 0; resumeAt = performance.now() + 1200; });
  let previousTime = performance.now();
  const animate = now => {
    if (reduceMotion.matches) { animationRunning = false; return; }
    const delta = Math.min((now - previousTime) / 1000, 0.04);
    previousTime = now;
    const cycle = loopWidth();
    if (cycle > 0 && !paused()) {
      track.scrollLeft += 24 * delta;
      if (track.scrollLeft >= cycle) track.scrollLeft -= cycle;
    }
    requestAnimationFrame(animate);
  };
  const runAnimation = () => {
    if (animationRunning || reduceMotion.matches) return;
    animationRunning = true; previousTime = performance.now(); requestAnimationFrame(animate);
  };
  reduceMotion.addEventListener?.("change", () => { if (reduceMotion.matches) track.scrollLeft = 0; else runAnimation(); });
  runAnimation();
})();




// Tono continuo del recorrido: cambia con el avance del scroll.
(() => {
  const section = document.querySelector('#recorrido');
  const art = section?.querySelector('.story-art');
  if (!section || !art) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  art.style.transition = reduced ? 'none' : 'filter .18s linear, background .8s ease';
  let queued = false;
  const update = () => {
    const rect = section.getBoundingClientRect();
    const travel = Math.max(1, rect.height - innerHeight);
    const progress = Math.max(0, Math.min(1, -rect.top / travel));
    art.style.filter = `hue-rotate(${Math.round(progress * 220)}deg)`;
    queued = false;
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue, { passive: true });
  update();
})();


// La ilustración orbital avanza con el scroll de la sección.
(() => {
  const section = document.querySelector('#recorrido');
  const art = section?.querySelector('.story-art');
  const orbitA = art?.querySelector('.story-orbit-a');
  const orbitB = art?.querySelector('.story-orbit-b');
  if (!section || !art || !orbitA || !orbitB) return;

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const style = document.createElement('style');
  style.textContent = ".story-art{filter:hue-rotate(calc(var(--scroll-progress,0)*280deg));will-change:filter;transition:background .8s ease,filter .12s linear}.story-orbit{will-change:rotate}.story-orbit::after{content:'';position:absolute;left:50%;top:-4px;width:8px;height:8px;transform:translateX(-50%);border-radius:50%;background:#9bd7ff;box-shadow:0 0 10px 3px #55aaffaa}.story-orbit-b::after{width:7px;height:7px;background:#39ffb0;box-shadow:0 0 10px 3px #39ff8888}@media(prefers-reduced-motion:reduce){.story-art{will-change:auto}.story-orbit{will-change:auto}}";
  document.head.append(style);
  let queued = false;
  const clamp = value => Math.max(0, Math.min(1, value));
  const update = () => {
    const start = section.getBoundingClientRect().top + window.scrollY;
    const travel = Math.max(1, section.offsetHeight - window.innerHeight);
    const progress = clamp((window.scrollY - start) / travel);
    art.style.setProperty('--scroll-progress', progress.toFixed(4));
    art.style.filter = 'hue-rotate(' + Math.round(progress * 300) + 'deg)';
    if (!reduceMotion.matches) {
      orbitA.style.rotate = (progress * 360).toFixed(2) + 'deg';
      orbitB.style.rotate = (progress * -540).toFixed(2) + 'deg';
    } else {
      orbitA.style.rotate = '0deg';
      orbitB.style.rotate = '0deg';
    }
    queued = false;
  };
  const queueUpdate = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate, { passive: true });
  reduceMotion.addEventListener?.('change', queueUpdate);
  update();
})();
