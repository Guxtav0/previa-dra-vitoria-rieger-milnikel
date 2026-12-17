/* ==========================================================================
   Dra. Vitória Rieger Milnikel — Interactions, Parallax, Gallery & Lightbox
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Scroll progress bar
  const progressBar = document.querySelector('.scroll-progress');
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progressBar) progressBar.style.transform = `scaleX(${ratio})`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // Mobile drawer
  const toggle = document.querySelector('.menu-toggle');
  const drawer = document.getElementById('mobile-drawer');
  if (toggle && drawer) {
    const closeDrawer = () => {
      drawer.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
    };
    toggle.addEventListener('click', () => {
      const open = drawer.hidden;
      drawer.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    });
    drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', closeDrawer));
    window.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
  }

  // Section HUD observer
  const hudLinks = [...document.querySelectorAll('.hud-dot')];
  const sections = [...document.querySelectorAll('main > section[id]')];
  if (hudLinks.length && sections.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          hudLinks.forEach(l => l.classList.toggle('is-active', l.dataset.hud === id));
        }
      });
    }, { threshold: 0.45 });
    sections.forEach(s => io.observe(s));
  }

  // Interactive treatments selector -> notifies aligner angle
  const specItems = [...document.querySelectorAll('.spec-item')];
  const activateSpec = item => {
    specItems.forEach(el => {
      const active = el === item;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', String(active));
    });
    const mode = item.dataset.alignerMode;
    window.dispatchEvent(new CustomEvent('vitoria:aligner-mode', { detail: { mode } }));
  };
  specItems.forEach(item => {
    item.addEventListener('click', () => activateSpec(item));
    item.addEventListener('mouseenter', () => activateSpec(item));
  });

  // FAQ accordion
  document.querySelectorAll('.faq-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  // Draggable interactive gallery + progress bar + lightbox
  const track = document.getElementById('gallery-track');
  const galPrev = document.getElementById('gal-prev');
  const galNext = document.getElementById('gal-next');
  const galCount = document.getElementById('gallery-count');
  const galBar = document.getElementById('gallery-bar');
  const cards = [...document.querySelectorAll('.gallery-card')];

  const syncGallery = () => {
    if (!track || !cards.length) return;
    const maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
    const ratio = Math.min(1, Math.max(0, track.scrollLeft / maxScroll));
    const idx = Math.min(cards.length, Math.max(1, Math.round(ratio * (cards.length - 1)) + 1));
    if (galCount) galCount.textContent = `${String(idx).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
    if (galBar) galBar.style.width = `${Math.max(20, ratio * 100)}%`;
  };

  if (track) {
    track.addEventListener('scroll', syncGallery, { passive: true });
    let down = false, startX = 0, scrollStart = 0;
    track.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      down = true;
      startX = e.clientX;
      scrollStart = track.scrollLeft;
      track.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', e => {
      if (!down) return;
      track.scrollLeft = scrollStart - (e.clientX - startX);
    }, { passive: true });
    window.addEventListener('pointerup', () => {
      down = false;
      track.classList.remove('is-dragging');
    });

    const stepCard = dir => {
      const w = cards[0]?.getBoundingClientRect().width || 360;
      track.scrollBy({ left: dir * (w + 20), behavior: 'smooth' });
    };
    galPrev?.addEventListener('click', () => stepCard(-1));
    galNext?.addEventListener('click', () => stepCard(1));
    syncGallery();
  }

  // Lightbox
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCap = document.getElementById('lb-cap');
  let lbIndex = 0;
  const lbData = cards.map(c => ({
    src: c.querySelector('img')?.src || '',
    alt: c.querySelector('img')?.alt || '',
    cap: `${c.querySelector('h3')?.textContent || ''} — ${c.querySelector('p')?.textContent || ''}`
  }));

  const showLightbox = idx => {
    if (!lb || !lbData.length) return;
    lbIndex = (idx + lbData.length) % lbData.length;
    lbImg.src = lbData[lbIndex].src;
    lbImg.alt = lbData[lbIndex].alt;
    lbCap.textContent = lbData[lbIndex].cap;
    lb.hidden = false;
  };
  const closeLightbox = () => { if (lb) lb.hidden = true; };

  cards.forEach((c, i) => {
    c.querySelector('.gallery-zoom')?.addEventListener('click', () => showLightbox(i));
    c.querySelector('.gallery-media img')?.addEventListener('click', () => showLightbox(i));
  });
  document.getElementById('lb-close')?.addEventListener('click', closeLightbox);
  document.getElementById('lb-prev')?.addEventListener('click', () => showLightbox(lbIndex - 1));
  document.getElementById('lb-next')?.addEventListener('click', () => showLightbox(lbIndex + 1));
  lb?.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
  window.addEventListener('keydown', e => {
    if (!lb || lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showLightbox(lbIndex - 1);
    if (e.key === 'ArrowRight') showLightbox(lbIndex + 1);
  });

  // GSAP stagger entrance + smooth parallax (respecting prefers-reduced-motion)
  if (!reducedMotion && window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);

    const heroKids = document.querySelectorAll('[data-hero-stagger] > *');
    if (heroKids.length) {
      gsap.from(heroKids, {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity'
      });
    }

    document.querySelectorAll('[data-reveal]').forEach(el => {
      gsap.from(el, {
        y: 30,
        opacity: 0,
        duration: 0.75,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: el, start: 'top 84%', once: true }
      });
    });

    document.querySelectorAll('[data-parallax-y]').forEach(img => {
      gsap.to(img, {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: { trigger: img.closest('figure') || img, start: 'top bottom', end: 'bottom top', scrub: 0.6 }
      });
    });

    document.querySelectorAll('[data-parallax-x]').forEach(word => {
      gsap.to(word, {
        xPercent: -14,
        ease: 'none',
        scrollTrigger: { trigger: word.closest('section'), start: 'top bottom', end: 'bottom top', scrub: 0.6 }
      });
    });
  }
});
