// LLama Lab public pages: stage animations, agenda calendar and filters, sharing
// and the admin shortcut. Pages are prerendered; this only adds behaviour.
//
// Everything that belongs to a page is set up in mount(), which runs on load and again
// whenever the page is swapped without a reload (see "From page to page" at the end:
// that happens once the radio plays, so the music doesn't stop).
(() => {
  const d = document;
  const html = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const root = () => html.dataset.root || './';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // CSS ties the stage's shrinking to the scroll where it can (site.css); the loop does it elsewhere
  const SCROLL_FX = Boolean(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));
  // a screen too short for what pins to it, a phone held sideways (site.css has the same line)
  const SHORT = matchMedia('(max-height: 500px)');
  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  // What the animation loop and the global handlers need from the current page.
  // the editors' shortcut's icons (Lucide's pencil, x and layout-grid)
  const ICON_PEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.17 6.81a1 1 0 0 0-3.99-3.98L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5zM15 5l4 4"/></svg>';
  const ICON_X = '<svg class="x" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  const ICON_GRID = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>';
  let page = {};
  let io = null;
  let rest = null;

  requestAnimationFrame(() => setTimeout(() => html.classList.add('ready'), 60));

  /* Lighter effects where the device can't keep up. For a few seconds after the page
     opens, watch how often frames come; if they come slowly, switch to html.lite (no
     grain, blur or llama details, ribbons that move only with the scroll: site.css) and
     remember it, so the next pages start light. The inline script in <head> applies the
     remembered choice before the first paint, and takes ?fx=lite, ?fx=full or ?fx=auto
     (forget) in the address, to compare. */
  const FX = 'llamalab:fx';
  const lite = () => html.classList.contains('lite');
  (() => {
    let chosen = null;
    try {
      chosen = localStorage.getItem(FX);
    } catch { /* not available: decide for this page only */ }
    if (RM || chosen || lite()) return;
    const gaps = [];
    let prev = 0;
    let begin = 0;
    const watch = (t) => {
      if (d.hidden) {
        prev = 0;
        requestAnimationFrame(watch);
        return;
      }
      if (!begin) begin = t;
      if (prev && t - begin > 1200) gaps.push(t - prev); // after the first second of loading
      prev = t;
      if (gaps.length < 150 && t - begin < 5000) {
        requestAnimationFrame(watch);
        return;
      }
      if (gaps.length < 40) return;
      gaps.sort((a, b) => a - b);
      const median = gaps[gaps.length >> 1];
      const hitches = gaps.filter((g) => g > 40).length / gaps.length;
      if (median > 22 || hitches > 0.15) {
        html.classList.add('lite');
        try {
          localStorage.setItem(FX, 'lite');
        } catch { /* not remembered */ }
      }
    };
    requestAnimationFrame(watch);
  })();

  /* toast */
  let toastEl;
  let toastTimer;
  const toast = (text, time = 2400) => {
    if (!toastEl) {
      toastEl = d.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      d.body.append(toastEl);
    }
    toastEl.textContent = text;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), time);
  };

  /* Without internet, a note under the nav says the page is a saved copy, and from when
     (the service worker knows); a toast says when the connection is back. The offline
     page says it itself. */
  const WIFI_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.8M19 12.9a10 10 0 0 0-2.3-1.6M2 9.4a15 15 0 0 1 4.4-2.8M22 9.4a15 15 0 0 0-11.7-3.8M12 20h.01"/></svg>';
  let note = null;
  const savedAt = (url) => new Promise((resolve) => {
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!sw) {
      resolve(null);
      return;
    }
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), 1500);
    channel.port1.onmessage = (e) => {
      clearTimeout(timer);
      resolve(e.data || null);
    };
    sw.postMessage({ type: 'saved', url }, [channel.port2]);
  });
  async function offlineNote() {
    if (navigator.onLine || d.body.classList.contains('offline-page')) {
      if (note) note.hidden = true;
      return;
    }
    if (!note) {
      note = d.createElement('div');
      note.className = 'offline-note';
      note.setAttribute('role', 'status');
      d.body.append(note);
    }
    const at = await savedAt(location.href);
    const t = at ? new Date(at) : null;
    const when = !t ? '' : `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}` === today ? 'hoje' : `em ${pad(t.getDate())}/${pad(t.getMonth() + 1)}`;
    note.innerHTML = `${WIFI_OFF}Sem internet${when ? ` <span>· salva ${when}</span>` : ''}`;
    note.hidden = navigator.onLine;
  }
  addEventListener('offline', offlineNote);
  addEventListener('online', () => {
    if (note && !note.hidden) toast('A conexão voltou ✺');
    if (note) note.hidden = true;
  });

  // the site opened as an installed app (from the home screen), not in a browser tab
  const installed = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui), (display-mode: window-controls-overlay)').matches || navigator.standalone === true;

  // The installed app stays upright, as its manifest asks. Asked here too: an app installed
  // before the manifest said so keeps turning until Android updates it. Browsers refuse it
  // where they don't allow it (a tab, a computer, an iPhone), and nothing changes there.
  if (installed() && screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(() => { /* refused: the manifest's line is what holds */ });

  /* Installing: where the browser can install the site (Chrome, Edge, Samsung Internet), a
     quiet "Instalar o app" at the end of the phone menu and in the footer, and a strip under the
     nav once the visitor has looked around a little (invite(), below). iPhones have no install
     button for sites, so there the same buttons show the way through Compartilhar. An app's own
     browser (Instagram's, Facebook's, TikTok's…) can't put a site on the home screen, so on an
     iPhone it gets none of them: the way starts in Safari. */
  let installPrompt = null;
  const IPAD = /ipad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const IOS = IPAD || /iphone|ipod/i.test(navigator.userAgent);
  const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|LinkedInApp|Snapchat|Pinterest|\bLine\//i.test(navigator.userAgent);
  const canInstall = () => !installed() && !html.hasAttribute('data-preview') && Boolean(installPrompt || (IOS && !IN_APP));
  const showInstall = () => {
    const can = canInstall();
    $$('[data-install]').forEach((el) => {
      el.hidden = !can;
    });
    invite();
  };

  /* The strip under the nav (designs/21-instalar; its texts are in the admin's Capa e contatos).
     It waits until the visitor has looked around: a second page in this visit, or 30 seconds since
     it began. (Chrome offers installing only after a tap and 30 seconds on the site, but it counts
     earlier visits, so it can allow it the moment a page opens.) It stays away offline. "Agora
     não" (×) puts it off for 30 days, and so does its Instalar, which does what the menu's button
     does (below). Until answered it stays from page to page: the page swap leaves it in place.
     site.css leaves it out while the menu or the photo viewer is open. */
  const LATER = 'llamalab:app-later';
  const VISIT = 'llamalab:visit';
  let visit = { since: Date.now(), pages: 0 };
  try {
    visit = { ...visit, ...JSON.parse(sessionStorage.getItem(VISIT) || '{}') };
  } catch {
    // no storage: the visit is this page
  }
  const countPage = () => {
    visit.pages += 1;
    try {
      sessionStorage.setItem(VISIT, JSON.stringify(visit));
    } catch {
      // idem
    }
  };
  const putOff = () => {
    try {
      localStorage.setItem(LATER, String(Date.now()));
    } catch {
      // then it comes back on the next visit
    }
  };
  const putOffNow = () => {
    try {
      return Date.now() - Number(localStorage.getItem(LATER) || 0) < 30 * 864e5;
    } catch {
      return false;
    }
  };
  const inviteBar = $('#app-invite');
  // just under the nav, whatever its height
  const placeInvite = () => {
    const nav = $('#nav');
    if (inviteBar && nav && !inviteBar.hidden) inviteBar.style.top = `${Math.round(nav.getBoundingClientRect().bottom + 8)}px`;
  };
  let inviteTimer = 0;
  function invite() {
    if (!inviteBar) return;
    clearTimeout(inviteTimer);
    if (!canInstall() || putOffNow() || !navigator.onLine) {
      inviteBar.hidden = true;
      return;
    }
    if (!inviteBar.hidden) return;
    const wait = visit.pages >= 2 ? 0 : visit.since + 30000 - Date.now();
    if (wait > 0) {
      inviteTimer = setTimeout(invite, wait + 50);
      return;
    }
    inviteBar.hidden = false;
    placeInvite();
  }
  if (inviteBar) {
    const answered = () => {
      putOff();
      inviteBar.classList.add('out');
      setTimeout(() => {
        inviteBar.hidden = true;
        inviteBar.classList.remove('out');
      }, RM ? 0 : 350);
    };
    $('.app-x', inviteBar).addEventListener('click', answered);
    $('.install', inviteBar).addEventListener('click', answered);
    addEventListener('resize', placeInvite);
    addEventListener('online', invite);
    addEventListener('offline', invite);
  }
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPrompt = e;
    showInstall();
  });
  addEventListener('appinstalled', () => {
    installPrompt = null;
    showInstall();
  });
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';
  const MORE = '<svg class="dots" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5.5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="18.5" cy="12" r="1.9"/></svg>';
  // The way in iOS 26's Safari, as Apple's guide has it ("Transforme um site em um app no Safari"):
  // Compartilhar went into the ⋯ button ("Menu da Página"), unless the bar is laid out as before.
  function iosTip() {
    const device = IPAD ? 'iPad' : 'iPhone';
    const dim = d.createElement('div');
    dim.className = 'ios-dim';
    const tip = d.createElement('div');
    tip.className = 'ios-tip';
    tip.setAttribute('role', 'dialog');
    tip.setAttribute('aria-modal', 'true');
    tip.setAttribute('aria-label', `Como instalar no ${device}`);
    tip.innerHTML = `<h2>Instale no ${device}</h2><p>O LLama Lab vira um app na tela inicial e funciona até sem internet.</p><ol><li><span>Toque em <span class="sh">${MORE}<span class="sr">Menu da Página</span></span> e depois em <span class="sh">${SHARE}</span> <b>Compartilhar</b>.<small>Se o <span class="sh">${SHARE}<span class="sr">Compartilhar</span></span> já aparece na barra do navegador, é direto nele.</small></span></li><li><span>Role a lista e toque em <b>Adicionar à Tela de Início</b>.</span></li><li><span>Deixe <span class="tg" aria-hidden="true"></span> <b>Abrir como App da Web</b> ligado e toque em <b>Adicionar</b>.</span></li></ol><button class="btn btn-k" type="button">Entendi</button>`;
    const close = () => {
      dim.remove();
      tip.remove();
      d.removeEventListener('keydown', onKey);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    dim.addEventListener('click', close);
    $('button', tip).addEventListener('click', close);
    d.addEventListener('keydown', onKey);
    d.body.append(dim, tip);
    $('button', tip).focus();
  }
  d.addEventListener('click', async (e) => {
    if (!e.target.closest('.install')) return;
    if (installPrompt) {
      const ask = installPrompt;
      installPrompt = null;
      ask.prompt();
      await ask.userChoice.catch(() => null);
      showInstall();
    } else if (IOS) {
      iosTip();
    }
  });


  /* The photo viewer, on an album's page (/fotos/<album>/): the photos large, on black. On
     phones a swipe goes to the next one (its neighbours peek at the edges); on computers the
     arrows, the keyboard and a strip of small photos. The address follows it (#foto-un7ajd, the
     photo's own: photoId() in parts.js), so a photo can be linked to, and the back button closes
     it. "Salvar foto" turns the photo into a JPEG, what phones and Instagram handle best: on
     iPhone it goes to the share sheet ("Salvar imagem", Instagram), the only way into Photos;
     elsewhere it downloads. Without JavaScript each photo is a link to itself. */
  const ICON_SAVE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
  const ICON_SEND = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 7l-4-4-4 4M12 3v12"/></svg>';
  const vw = { el: null, album: null, items: [], i: 0, pushed: false, back: null, closing: false };
  let offHash = null;
  // the page zoomed in with two fingers (the browser's own zoom)
  const pageZoomed = () => Boolean(window.visualViewport && visualViewport.scale > 1.01);
  // numbered with as many digits as the album's last photo, so any program lists them in order
  const fileName = (album, n) => `llamalab-${album.album || 'foto'}-${String(n).padStart(album.digits || 2, '0')}.jpg`;

  // The photo as a JPEG (a File, ready to share or download), with the LLama Lab mark when the
  // site asks for it (src/config.js PHOTOS.mark).
  async function jpeg(item, album) {
    const res = await fetch(item.full, { mode: 'cors', credentials: 'omit' });
    if (!res.ok || !/^image\/(?!svg)/.test(res.headers.get('content-type') || '')) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    let pic;
    try {
      pic = await createImageBitmap(blob);
    } catch {
      pic = new Image();
      pic.src = URL.createObjectURL(blob);
      await pic.decode();
    }
    const canvas = d.createElement('canvas');
    canvas.width = pic.naturalWidth || pic.width;
    canvas.height = pic.naturalHeight || pic.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(pic, 0, 0);
    if (pic.close) pic.close();
    else URL.revokeObjectURL(pic.src);
    if (album.mark) await mark(ctx, canvas.width, canvas.height, album);
    const out = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    return new File([out], fileName(album, item.n), { type: 'image/jpeg' });
  }

  // The mark: the llama and "LLama Lab · @llama.etc", small, at the bottom left, with whoever
  // took the photo.
  async function mark(ctx, w, h, album) {
    const sym = d.getElementById('ll-sym');
    const u = Math.max(w, h) / 1080;
    const x = Math.round(28 * u);
    const y = h - Math.round(30 * u);
    if (sym) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sym.getAttribute('viewBox')}">${sym.innerHTML}</svg>`;
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      await img.decode().catch(() => {});
      const lh = 62 * u;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.5)';
      ctx.shadowBlur = 10 * u;
      if (img.naturalWidth) ctx.drawImage(img, x, y - lh, lh * (119.9 / 193), lh);
      ctx.restore();
    }
    await Promise.all([d.fonts.load(`${Math.round(30 * u)}px Anton`), d.fonts.load(`600 ${Math.round(15 * u)}px Outfit`)]).catch(() => {});
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,.6)';
    ctx.shadowBlur = 8 * u;
    const tx = x + (sym ? 48 * u : 0);
    ctx.font = `${Math.round(30 * u)}px Anton, Impact, sans-serif`;
    ctx.fillText('LLAMA LAB', tx, y - 26 * u);
    ctx.font = `600 ${Math.round(15 * u)}px Outfit, sans-serif`;
    ctx.fillText(`@LLAMA.ETC${album.credit ? ` · FOTO ${album.credit.toUpperCase()}` : ''}`, tx, y - 4 * u);
    ctx.restore();
  }

  function download(file) {
    const a = d.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    d.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  const canShareFile = (file) => Boolean(navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));

  async function busy(btn, fn) {
    if (btn.classList.contains('busy')) return;
    btn.classList.add('busy');
    try {
      await fn();
    } catch (error) {
      if (!error || error.name !== 'AbortError') toast(navigator.onLine ? 'Não deu para preparar a foto. Tente de novo.' : 'Sem internet: a foto não veio.');
    } finally {
      btn.classList.remove('busy');
    }
  }

  function buildViewer() {
    const el = d.createElement('div');
    el.className = 'vw';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<div class="vw-top"><p class="vw-n" aria-live="polite"><b></b><span></span></p><button class="vw-x" type="button" aria-label="Fechar">×</button></div>
  <div class="vw-stage"><div class="vw-track"></div><button class="vw-prev" type="button" aria-label="Foto anterior">←</button><button class="vw-next" type="button" aria-label="Próxima foto">→</button><p class="vw-msg" role="status" hidden></p></div>
  <div class="vw-foot"><div class="vw-cred"></div><div class="vw-film" aria-hidden="true"></div><div class="vw-act"><button class="btn btn-solid" type="button" data-save aria-label="Salvar foto">${ICON_SAVE}<span>Salvar foto</span></button><button class="btn btn-ghost sh" type="button" data-send aria-label="Compartilhar a foto">${ICON_SEND}<span>Compartilhar</span></button></div></div>`;
    d.body.append(el);
    $('.vw-x', el).addEventListener('click', () => closeViewer());
    $('.vw-prev', el).addEventListener('click', () => show(vw.i - 1));
    $('.vw-next', el).addEventListener('click', () => show(vw.i + 1));
    $('.vw-film', el).addEventListener('click', (e) => {
      const t = e.target.closest('[data-n]');
      if (t) show(+t.dataset.n - 1);
    });
    $('[data-save]', el).addEventListener('click', (e) => busy(e.currentTarget, async () => {
      const file = await jpeg(vw.items[vw.i], vw.album);
      if (IOS && canShareFile(file)) await navigator.share({ files: [file] });
      else {
        download(file);
        toast('Foto salva ✺');
      }
    }));
    $('[data-send]', el).addEventListener('click', (e) => busy(e.currentTarget, async () => {
      const url = location.href;
      if (navigator.share) {
        const file = await jpeg(vw.items[vw.i], vw.album).catch(() => null);
        if (file && canShareFile(file)) {
          await navigator.share({ files: [file], title: vw.album.title || d.title });
          return;
        }
        await navigator.share({ title: vw.album.title || d.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast('Link da foto copiado ✺');
    }));
    // a swipe: the photos follow the finger, and past a third of a photo (or a quick flick) the
    // next one comes. Pinching zooms the page, as anywhere; zoomed in, a drag moves around the
    // photo instead (.vw-stage.zoomed hands it to the browser), until it's zoomed out again.
    const stage = $('.vw-stage', el);
    const track = $('.vw-track', el);
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || e.target.closest('button') || pageZoomed()) return;
      drag = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId, dx: 0, on: false };
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      if (!drag.on && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - drag.y)) {
        drag.on = true;
        track.classList.add('drag');
        stage.setPointerCapture(e.pointerId);
      }
      if (drag.on) {
        drag.dx = dx;
        track.style.setProperty('--dx', `${dx}px`);
      }
    });
    const end = () => {
      if (!drag) return;
      const { dx, t, on } = drag;
      drag = null;
      track.classList.remove('drag');
      track.style.setProperty('--dx', '0px');
      if (!on) return;
      const quick = Math.abs(dx) > 30 && Date.now() - t < 280;
      if (Math.abs(dx) > stage.clientWidth / 3 || quick) show(vw.i + (dx < 0 ? 1 : -1));
    };
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    if (window.visualViewport) visualViewport.addEventListener('resize', () => stage.classList.toggle('zoomed', pageZoomed()));
    // keyboard: arrows, Esc, and Tab stays inside (wherever the focus is while it's open)
    d.addEventListener('keydown', (e) => {
      if (!viewerOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') show(vw.i + 1);
      else if (e.key === 'ArrowLeft') show(vw.i - 1);
      else if (e.key === 'Escape') closeViewer();
      else if (e.key === 'Tab') {
        const focusable = $$('button,a[href]', el).filter((b) => b.offsetParent !== null);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && d.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && d.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      } else return;
      e.stopPropagation();
    }, true);
    return el;
  }

  // The photos near the one in sight get their large version (the small one shows meanwhile).
  function load(i) {
    const fig = vw.el && $$('.vw-track figure', vw.el)[i];
    const item = vw.items[i];
    if (!fig || !item) return;
    const img = $('img', fig);
    if (!img.src) img.src = item.thumb;
    if (fig.dataset.full || !navigator.onLine) return;
    fig.dataset.full = '1';
    const big = new Image();
    big.onload = () => {
      if (big.naturalWidth > 1) img.src = item.full;
    };
    big.onerror = () => {
      delete fig.dataset.full;
    };
    big.src = item.full;
  }

  function show(i) {
    const n = vw.items.length;
    if (!n) return;
    vw.i = Math.max(0, Math.min(n - 1, i));
    const { el, album } = vw;
    const item = vw.items[vw.i];
    const figs = $$('.vw-track figure', el);
    figs.forEach((f, k) => f.classList.toggle('on', k === vw.i));
    $('.vw-track', el).style.setProperty('--i', vw.i);
    $('.vw-n b', el).textContent = item.n;
    // the album's title apart: held sideways, only "de 119" stays (site.css)
    $('.vw-n span', el).innerHTML = `de ${n}${album.title ? `<span class="vw-alb"> · ${escHtml(album.title)}</span>` : ''}`;
    $('.vw-prev', el).disabled = vw.i === 0;
    $('.vw-next', el).disabled = vw.i === n - 1;
    for (const k of [vw.i, vw.i + 1, vw.i - 1, vw.i + 2]) load(k);
    const from = Math.max(0, Math.min(vw.i - 5, n - 11));
    $('.vw-film', el).innerHTML = vw.items.slice(from, from + 11).map((it) => `<i data-n="${it.n}"${it === item ? ' class="on"' : ''} style="background-image:url('${it.thumb.replace(/'/g, '%27')}')"></i>`).join('');
    history.replaceState(history.state, '', `#${item.id}`);
  }

  function openViewer(album, items, i, from, { push = true } = {}) {
    if (!vw.el) vw.el = buildViewer();
    const { el } = vw;
    vw.album = album;
    vw.items = items;
    vw.back = from;
    el.setAttribute('aria-label', `Fotos: ${album.title || ''}`);
    $('.vw-track', el).innerHTML = items.map((it) => `<figure><img alt="Foto ${it.n} de ${items.length}" width="${it.w}" height="${it.h}" decoding="async"></figure>`).join('');
    const ig = album.handle ? ` · <a href="https://instagram.com/${encodeURIComponent(album.handle)}" target="_blank" rel="noopener">@${escHtml(album.handle)}</a>` : '';
    // the album, date and place apart from the credit: held sideways, only the credit stays (site.css)
    const where = [album.title, album.when, album.venue].filter(Boolean).join(' · ');
    $('.vw-cred', el).innerHTML = `${album.credit || ig ? `<b>Foto${album.credit ? `: ${escHtml(album.credit)}` : ''}${ig}</b>` : ''}${where ? `<span class="vw-where">${escHtml(where)}</span>` : ''}<p class="vw-tip">Postou? Marca a @llama.etc <span class="st">✺</span></p>`;
    el.hidden = false;
    $('.vw-stage', el).classList.toggle('zoomed', pageZoomed()); // the album's page may be zoomed in already
    html.classList.add('vw-open');
    if (push) {
      history.pushState({ ...(history.state || {}), vw: true }, '', `#${items[i].id}`);
      vw.pushed = true;
    } else {
      vw.pushed = false;
    }
    show(i);
    const x = $('.vw-x', el);
    x.focus({ preventScroll: true });
    // opened by the address as the page loads: the browser then focuses the photo the address
    // names, behind the viewer, so × takes it back
    if (d.readyState !== 'complete') {
      addEventListener('load', () => {
        if (viewerOpen() && !el.contains(d.activeElement)) x.focus({ preventScroll: true });
      }, { once: true });
    }
  }

  // fromHistory: the back button closed it (the address is already the page's).
  function closeViewer({ fromHistory = false } = {}) {
    if (!vw.el || vw.el.hidden) return;
    vw.el.hidden = true;
    html.classList.remove('vw-open');
    if (!fromHistory) {
      if (vw.pushed) {
        vw.closing = true; // the popstate this causes isn't a page change
        history.back();
      } else history.replaceState(history.state, '', location.pathname + location.search);
    }
    vw.pushed = false;
    // back to the photo that was in sight, on the page
    const at = vw.items[vw.i] && $(`.jg a[data-n="${vw.items[vw.i].n}"]`);
    const target = at || vw.back;
    if (target) {
      target.focus({ preventScroll: true });
      if (at) at.scrollIntoView({ block: 'nearest' });
    }
  }
  const viewerOpen = () => Boolean(vw.el && !vw.el.hidden);
  const escHtml = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* "+35", the album's photos a strip leaves out (an event's page, the home page's Fotos), or
     "Ver o álbum" when it shows them all: smaller screens show fewer of them (site.css), so it's
     counted here from the ones in sight, and again when the window changes size. The page comes
     with the count for a computer's screen. */
  function countStrips() {
    $$('.strip[data-photos]').forEach((strip) => {
      const tile = $('.more', strip);
      if (!tile) return;
      const seen = $$(':scope > a:not(.more)', strip).filter((a) => a.getClientRects().length).length;
      const left = Number(strip.dataset.photos) - seen;
      const b = $('b', tile);
      const text = left > 0 ? `+${left}` : 'Ver o álbum';
      if (b.textContent !== text) b.textContent = text;
      tile.classList.toggle('whole', left <= 0);
    });
  }

  /* In the big titles, accents and cedillas have an edge where they reach another line (site.css).
     An accent on the first line and a cedilla on the last reach none, so they're marked here to
     go without it: it would show over the stage's lights. Again once the fonts are in and when the
     window changes size. */
  function titleEdges() {
    $$('.sw[data-w]').forEach((word) => {
      const words = $$('.sw', word.closest('h1,h2'));
      word.classList.toggle('top', word.offsetTop === words[0].offsetTop);
      word.classList.toggle('end', word.offsetTop === words[words.length - 1].offsetTop);
    });
  }

  /* The line-up on the Sobre page: the team's posters in a pile, whoever is on stage in front.
     Picking someone else opens the pile like a hand of cards and closes it with their poster on
     top. The two posters trade places while they're side by side, so neither cuts through the
     other.
     Everything is drawn from one number, `at`, who's in front as a place on a ring: 0.5 is
     halfway from the first to the second. A spring takes it to whoever was picked, from where it
     is and at the speed it has, so a change of mind halfway turns around instead of jumping; a
     finger (or the mouse) holding the poster moves it itself. Only transforms and opacities
     change, and nothing runs while the pile is still.
     The places at rest (PLACE) are also in site.css, for pages without JavaScript. */
  const PLACE = { front: 1.6, left: { y: 2, turn: -7.5 }, right: { y: 1, turn: 8.5 }, x: 12, size: 0.95, dim: 0.48 };
  const PILE = {
    pick: [11, 0.84], // the spring for a pick: its pace (rad/s) and damping (1 lands without passing)
    start: 0.06, //      seconds its pull takes to build up, so the posters set off instead of jerking
    fan: [8, 0.72], //   for the posters behind, fanning out when the page opens
    peek: [16, 1], //    for one of them coming out a little under the pointer
    swing: 41, //        how far the pile opens, in % of a poster's width to each side
    dip: 0.115, //       and how much smaller the posters get there
    wide: 45, //         how much of a poster that takes past each side of the pile
  };
  // a damped spring after dt seconds, exactly, however long the frame took: [where, speed]
  function spring(x, v, goal, [pace, damping], dt) {
    const off = x - goal;
    const fade = Math.exp(-damping * pace * dt);
    if (damping >= 1) {
      const b = v + pace * off;
      return [goal + (off + b * dt) * fade, (v - pace * b * dt) * fade];
    }
    const turn = pace * Math.sqrt(1 - damping * damping);
    const c = Math.cos(turn * dt);
    const s = Math.sin(turn * dt);
    return [
      goal + fade * (off * c + ((v + damping * pace * off) / turn) * s),
      fade * (v * c - ((damping * pace * v + pace * pace * off) / turn) * s),
    ];
  }

  function setupLineup() {
    const stage = $('.lu');
    if (!stage) return;
    const pile = $('.lu-pile', stage);
    const names = $$('.lu-n', stage);
    const lights = $$('.lu-lights > div', stage);
    const cards = $$('.lu-card', pile).map((el) => ({ el, shade: $(':scope > i', el), out: 0, v: 0, peek: 0 }));
    const n = cards.length;
    if (n < 2) return;
    const ring = n > 2; // two people just trade places, back and forth
    const last = Math.min(2, n / 2); // the place furthest back, behind the front poster's middle
    const { swing, dip } = PILE;
    const mix = (a, b, t) => a + (b - a) * t;
    const ease = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
    const who = (x) => ((Math.round(x) % n) + n) % n;
    // how far from the middle a poster is, in % of its width, u places from the front: from 0 in
    // front, out to the side (furthest halfway, where the two trade places), and back to where it
    // waits behind
    const reach = (u) => PLACE.x * u + swing * Math.sin(Math.PI * u);
    const HALF = 0.5;

    let at = 0;
    let v = 0;
    let to = 0;
    let aim = 0; // where the spring pulls: it follows `to`
    let lean = 0; // how much the open pile moves left, to stay in the window
    let fan = 1; // the posters behind: 0 hidden behind the front one, 1 in their places
    let fanV = 0;
    let fanned = 1;
    let drag = null;
    let raf = 0;
    let then = 0;

    function draw() {
      const spots = cards.map((card, k) => {
        let d = k - at;
        if (ring) d -= n * Math.round(d / n);
        const u = Math.min(Math.abs(d), last);
        const s = d < 0 ? -1 : 1;
        const side = d < 0 ? PLACE.left : PLACE.right;
        const open = Math.sin(Math.PI * u) ** 2;
        let x = reach(u);
        let { y, turn } = side;
        let size = 1 - (1 - PLACE.size) * u - dip * open;
        let dim = PLACE.dim * ease(u);
        if (u > 1) {
          // from its place behind to the other side's, through the middle (a curve that sets off
          // fast, as it got there, and with three people goes through without stopping)
          const t = (u - 1) / (last - 1);
          x = PLACE.x * (1 - t) ** 3 + (n === 3 ? 7 * t * t * (1 - t) : 0);
          y *= 1 - t;
          turn *= 1 - t;
          size = mix(PLACE.size, 0.9, t);
          dim = mix(PLACE.dim, 0.6, t);
        } else {
          y *= u;
          turn = mix(PLACE.front, turn, u);
        }
        x -= s * lean * open;
        return {
          card, u, s, glow: 1 - ease((u - 0.08) / 0.56), dim: dim * (1 - 0.55 * card.out),
          move: `translate(${(s * (x * fan + 6 * card.out)).toFixed(3)}%,${(y * fan).toFixed(3)}%) rotate(${(mix(PLACE.front, turn, fan) + s * card.out).toFixed(3)}deg) scale(${mix(1, size, fan).toFixed(4)})`,
        };
      });
      spots.forEach(({ card, move, dim, glow }, k) => {
        card.el.style.transform = move;
        card.shade.style.opacity = dim.toFixed(3);
        if (lights[k]) lights[k].style.opacity = Math.max(0.001, glow).toFixed(3); // never 0: see site.css
      });
      // the closest to the front on top; of two as far, the one at the right
      [...spots].sort((a, b) => a.u - b.u || b.s - a.s).forEach(({ card }, i) => {
        if (card.z !== n - i) card.el.style.zIndex = card.z = n - i;
      });
    }

    function frame(now) {
      raf = 0;
      if (!stage.isConnected) return; // another page was swapped in
      const dt = then ? Math.min(0.05, (now - then) / 1000) : 1 / 60;
      then = now;
      if (drag && drag.on) {
        v = mix(v, (drag.to - at) / dt, 0.5);
        at = aim = drag.to;
      } else {
        aim = mix(to, aim, Math.exp(-dt / PILE.start));
        [at, v] = spring(at, v, aim, PILE.pick, dt);
      }
      [fan, fanV] = spring(fan, fanV, fanned, PILE.fan, dt);
      let still = !(drag && drag.on) && Math.abs(at - to) < 5e-4 && Math.abs(v) < 0.01 && Math.abs(fan - fanned) < 1e-3 && Math.abs(fanV) < 0.01;
      for (const c of cards) {
        [c.out, c.v] = spring(c.out, c.v, c.peek, PILE.peek, dt);
        if (Math.abs(c.out - c.peek) < 1e-3 && Math.abs(c.v) < 0.01) c.out = c.peek;
        else still = false;
      }
      if (still) {
        at = aim = to = who(to);
        v = 0;
        fan = fanned;
      }
      draw();
      if (!still) raf = requestAnimationFrame(frame);
    }
    const run = () => {
      if (raf) return;
      then = 0;
      const r = pile.getBoundingClientRect();
      const right = ((innerWidth - r.right) / r.width) * 100;
      lean = Math.max(0, Math.min(PILE.wide - right, (r.left / r.width) * 50 - right / 2));
      raf = requestAnimationFrame(frame);
    };

    // goal: a place on the ring (any whole number), or between the two people there are
    function go(goal, { jump = false } = {}) {
      to = goal;
      fanned = 1;
      names.forEach((b, k) => b.setAttribute('aria-pressed', String(k === who(to))));
      if (RM || jump) {
        at = aim = to;
        v = 0;
        fan = 1;
        draw();
        return;
      }
      if (at === to && fan === 1) return;
      cards.forEach((c) => { c.peek = 0; });
      run();
    }
    // the shorter way round to a person, from where the pile is heading: picked while it moves,
    // someone further on is reached going on, not turning back
    const show = (k, opts) => go(ring ? k - n * Math.round((k - at - v * 0.1) / n) : k, opts);
    const next = () => go(ring ? to + 1 : 1 - to);

    names.forEach((b, k) => {
      // the pointer picks whoever it stops on, not the names it crosses on its way
      let timer;
      b.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') timer = setTimeout(show, 80, k);
      });
      b.addEventListener('pointerleave', () => clearTimeout(timer));
      b.addEventListener('focus', () => show(k));
      b.addEventListener('click', () => {
        clearTimeout(timer);
        show(k);
        // on phones the pile is under the names: bring it into sight, above the radio (site.css
        // has the margins), unless half of it already is
        const r = pile.getBoundingClientRect();
        const radio = parseFloat(getComputedStyle(html).getPropertyValue('--radio-space')) || 0;
        if (innerHeight - radio - r.top < r.height / 2) pile.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
      });
    });

    /* Held and pulled sideways, the front poster follows the finger; let go past a third of the
       way, or with a flick, it goes behind and the next one comes. */
    const pulled = (x) => { // the place where a poster is x % from the middle (reach(), the other way)
      const far = Math.abs(x);
      if (far >= reach(HALF)) return 0.499;
      let [lo, hi] = [0, HALF];
      for (let i = 0; i < 20; i += 1) {
        const mid = (lo + hi) / 2;
        if (reach(mid) < far) lo = mid;
        else hi = mid;
      }
      return lo;
    };
    let dragged = false;
    pile.addEventListener('pointerdown', (e) => {
      dragged = false;
      if (!e.isPrimary || e.button) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false };
    });
    pile.addEventListener('pointermove', (e) => {
      if (!drag) {
        // a poster behind comes out a little under the pointer, once the pile is still
        const over = e.pointerType === 'mouse' && !RM && e.target.closest('.lu-card');
        const peeks = cards.map((c, k) => Number(c.el === over && k !== who(to)));
        if (Math.abs(at - to) < 0.02 && peeks.some((p, k) => p !== cards[k].peek)) {
          cards.forEach((c, k) => { c.peek = peeks[k]; });
          run();
        }
        return;
      }
      if (e.pointerId !== drag.id) return;
      if (!drag.on) {
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
        // from where the pile is, also while it's still moving
        const base = ring ? Math.round(at) : Math.min(1, Math.max(0, Math.round(at)));
        const off = base - at;
        drag = { ...drag, on: true, base, x: e.clientX, from: Math.sign(off) * reach(Math.min(HALF, Math.abs(off))), w: pile.offsetWidth };
        dragged = true;
        fanned = 1;
        cards.forEach((c) => { c.peek = 0; });
        pile.setPointerCapture(e.pointerId);
      }
      const x = drag.from + ((e.clientX - drag.x) / drag.w) * 100;
      const end = !ring && (x > 0 ? drag.base === 0 : drag.base === 1); // nobody on that side
      drag.to = drag.base - Math.sign(x) * pulled(x) * (end ? 0.3 : 1);
      if (!RM) run();
    });
    const drop = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { on, base, to: here } = drag;
      drag = null;
      if (!on) return;
      const goes = (RM ? here : at + v * 0.1) - base;
      const goal = base + (Math.abs(goes) > 0.22 ? Math.sign(goes) : 0);
      go(ring ? goal : Math.min(1, Math.max(0, goal)));
      run();
    };
    pile.addEventListener('pointerup', drop);
    pile.addEventListener('pointercancel', drop);
    pile.addEventListener('pointerleave', () => {
      if (drag || !cards.some((c) => c.peek)) return;
      cards.forEach((c) => { c.peek = 0; });
      run();
    });
    pile.addEventListener('click', (e) => {
      const card = e.target.closest('.lu-card');
      if (!card || dragged) return;
      const k = Number(card.dataset.k);
      if (k === who(to)) next();
      else show(k);
    });

    // in the admin's preview, the person whose field is being edited (src/admin/spotlight.js)
    stage.addEventListener('llama:lit', (e) => {
      const of = e.target.closest('[data-k]');
      if (of) show(Number(of.dataset.k), { jump: true });
    });

    // The page opens with the front poster alone; once it's there, the others fan out from behind
    // it. (The admin's preview has no entrances, and no js class.)
    if (html.classList.contains('js') && !RM) {
      fan = fanned = 0;
      const pic = $('img', cards[0].el);
      const there = !pic || pic.complete ? Promise.resolve() : new Promise((ok) => {
        pic.addEventListener('load', ok);
        pic.addEventListener('error', ok);
        setTimeout(ok, 2500);
      });
      there.then(() => setTimeout(() => {
        fanned = 1;
        if (fan < 1) run();
      }, 380));
    }
    draw();
  }

  // The album on the page: its photos open the viewer; "Baixar todas" makes a .zip of them as
  // JPEGs, on computers.
  function setupAlbum() {
    if (offHash) removeEventListener('hashchange', offHash);
    offHash = null;
    const grid = $('.jg');
    if (!grid) return;
    // (a copy of the page saved before 08/12/2026 has no ids: there they go by number)
    const items = $$('a[data-n]', grid).map((a) => ({ id: a.id || `foto-${a.dataset.n}`, full: a.href, thumb: $('img', a).getAttribute('src'), w: +a.dataset.w || 3, h: +a.dataset.h || 2, n: +a.dataset.n }));
    const album = { ...grid.dataset, digits: Math.max(2, String(items.length).length) };
    grid.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-n]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      openViewer(album, items, +a.dataset.n - 1, a);
    });
    // a link to one of the photos: by its own address or, in links made until 08/12/2026, by its
    // number (#foto-12). One to a photo the team took out says so, instead of just opening the album.
    const fromHash = () => {
      const { hash } = location;
      if (!hash.startsWith('#foto-') || viewerOpen()) return;
      const i = items.findIndex((it) => hash === `#${it.id}` || hash === `#foto-${it.n}`);
      if (i >= 0) openViewer(album, items, i, null, { push: false });
      else toast('Essa foto não está mais no álbum.', 6000);
    };
    fromHash();
    // and one from the same page
    offHash = fromHash;
    addEventListener('hashchange', fromHash);
    const zipBtn = $('[data-zip]');
    if (zipBtn && items.length > 1 && matchMedia('(pointer: fine)').matches) {
      zipBtn.hidden = false;
      const label = zipBtn.innerHTML;
      zipBtn.addEventListener('click', async () => {
        if (zipBtn.classList.contains('busy')) return;
        zipBtn.classList.add('busy');
        try {
          const { zip } = await import(new URL('src/zip.js', new URL(root(), location.href)).href);
          const files = [];
          for (const item of items) {
            zipBtn.textContent = `Preparando ${files.length + 1} de ${items.length}…`;
            const file = await jpeg(item, album);
            files.push({ name: file.name, blob: file });
          }
          download(new File([await zip(files)], `llamalab-${album.album || 'fotos'}.zip`, { type: 'application/zip' }));
          toast('Fotos baixadas ✺');
        } catch {
          toast(navigator.onLine ? 'Não deu para juntar as fotos. Tente de novo.' : 'Sem internet: as fotos não vieram.');
        } finally {
          zipBtn.innerHTML = label;
          zipBtn.classList.remove('busy');
        }
      });
    }
  }

  /* The round button's text closes its circle: parts.js stretches it with textLength, which
     Firefox ignores on a textPath. So the letters are spread here, in every browser (where
     textLength works, it then has nothing left to do): the space the text is short of, or
     over, shared between them. Measured on a straight, hidden copy at the stylesheet's
     spacing: on the curve, Firefox only counts the letters that fit. */
  function closeRings() {
    $$('.mt textPath[textLength]').forEach((tp) => {
      const text = tp.parentNode;
      const copy = text.cloneNode(false);
      copy.style.letterSpacing = '';
      copy.setAttribute('visibility', 'hidden');
      copy.textContent = tp.textContent;
      text.after(copy);
      try {
        const have = copy.getComputedTextLength();
        const n = copy.getNumberOfChars();
        if (!have || !n) return; // not drawn: the stylesheet's spacing stays
        const spacing = parseFloat(getComputedStyle(copy).letterSpacing) || 0;
        text.style.letterSpacing = `${spacing + (Number(tp.getAttribute('textLength')) - have) / n}px`;
      } catch {
        /* not drawn */
      } finally {
        copy.remove();
      }
    });
  }

  /* The Backstage strip on the home page pins while its track runs sideways (site.css). Once it
     pins, the track waits a quarter of a screen, then runs 3.8 px for each px scrolled, however
     long it is, and waits again at the end: the section is as tall as that takes (the screen,
     the two waits and the run). With the run alone over a fixed height, a longer track ran
     faster, and the first card left as soon as it showed. On phones the track is a row to
     swipe, and the section keeps site.css's height; on a phone held sideways too, where the
     pinned cards were taller than the screen. Measured when a page mounts (so a swapped page
     scrolls back to the right place) and when the window changes size. */
  const PIN = { pause: 0.25, pace: 3.8 };
  function measureTrack() {
    const { bs, track } = page;
    page.trackSize = `${innerWidth}x${innerHeight}`;
    if (innerWidth <= 760 || SHORT.matches) {
      bs.style.height = '';
      page.pinned = null;
      return;
    }
    // the pinned column's height, 100vh: on tablets it stays put while the address bar comes and goes
    const pin = $('.pin', bs);
    const screen = pin ? pin.offsetHeight : innerHeight;
    const run = Math.max(0, track.scrollWidth - innerWidth);
    const pause = run ? screen * PIN.pause : 0;
    bs.style.height = `${Math.round(screen + 2 * pause + run / PIN.pace)}px`;
    page.pinned = { run, pause };
  }

  function mount() {
    // a page swapped in (the radio's): the viewer belonged to the old one
    if (viewerOpen()) closeViewer({ fromHistory: true });
    setupAlbum();
    setupLineup();
    countStrips();
    titleEdges();

    /* events that already ended (the daily rebuild also moves them), and the Agenda's
       highlights once none is left */
    $$('[data-until]').forEach((el) => {
      if (el.dataset.until < today) el.remove();
    });
    $$('.dm').forEach((strip) => {
      if (!$('.dm-card:not(.dm-ask)', strip)) strip.remove();
    });

    /* the offline page, which the service worker shows for pages this device hasn't saved */
    $$('[data-retry]').forEach((btn) => btn.addEventListener('click', () => location.reload()));
    $$('[data-app-note]').forEach((el) => {
      el.hidden = installed();
    });
    // the installed app has no address bar: "Área da equipe" (footer) leads to the admin, which
    // matters on iPhone, where the app keeps its own sign-in apart from Safari
    $$('[data-app-only]').forEach((el) => {
      el.hidden = !installed() || html.hasAttribute('data-preview');
    });
    // one more page seen in this visit (the strip that invites to install waits for the second)
    countPage();
    showInstall();

    /* reveal on scroll */
    if (io) io.disconnect();
    const observer = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        observer.unobserve(e.target);
      }
    }), { threshold: 0.12 });
    io = observer;
    $$('[data-r],[data-split],[data-io]').forEach((el) => observer.observe(el));

    /* animations rest where nobody sees them, so phones can idle: site.css pauses what's
       inside a .rest (the stages, every llama, the footer's round badge) */
    if (rest) rest.disconnect();
    rest = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('rest', !e.isIntersecting)), { rootMargin: '120px 0px' });
    $$('.hero,.phero,.lu,.nf404,.llama,.magnet').forEach((el) => rest.observe(el));

    /* the Contrate page's index glides down to each service (only these links: coming from
       another page, the page opens there at once) */
    $$('.np-index a').forEach((a) => a.addEventListener('click', () => {
      if (RM) return;
      html.style.scrollBehavior = 'smooth';
      setTimeout(() => { html.style.scrollBehavior = ''; }, 1000);
    }));

    /* videos are their thumbnail until someone presses play: YouTube's player loads then */
    $$('.video .yt[data-yt]').forEach((link) => link.addEventListener('click', (e) => {
      const id = link.dataset.yt;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || !/^[\w-]{11}$/.test(id)) return;
      e.preventDefault();
      const frame = d.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
      frame.title = link.getAttribute('aria-label') || 'Vídeo';
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen = true;
      link.replaceWith(frame);
    }));

    /* spotlight follows the pointer on dark heroes */
    $$('.hero,.phero,.nf404').forEach((stage) => {
      const target = $('.hero-in', stage) || stage;
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        target.style.setProperty('--mx', `${e.clientX - r.left}px`);
        target.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });

    /* headbang: on hover, and the main llama while scrolling. The big llama on the home
       page stays out of it: it only lifts a little on hover (site.css). */
    const llamas = $$('.llama').filter((l) => !l.closest('.hero'));
    llamas.forEach((l) => {
      l.addEventListener('pointerenter', () => l.classList.add('bang'));
      l.addEventListener('pointerleave', () => l.classList.remove('bang'));
    });

    /* ribbons: each repeats its phrase data-n times (parts.js) and loops by one phrase's length,
       measured on a straight, hidden copy of the text: on the curve, Firefox only counts the
       letters that fit, and its getSubStringLength() is off. */
    const tps = $$('.ribbons textPath');
    const measure = () => {
      page.unit = tps.map((tp) => {
        const copy = d.createElementNS('http://www.w3.org/2000/svg', 'text');
        copy.setAttribute('class', 'rb-text');
        copy.setAttribute('visibility', 'hidden');
        copy.append(...[...tp.childNodes].map((n) => n.cloneNode(true)));
        tp.parentNode.after(copy);
        try {
          // the second phrase's first letter (SVG drops the text's final space)
          const second = (copy.getNumberOfChars() + 1) / (Number(tp.dataset.n) || 4);
          return copy.getStartPositionOfChar(second).x - copy.getStartPositionOfChar(0).x || 900;
        } catch {
          return 900;
        } finally {
          copy.remove();
        }
      });
    };

    /* poster that follows the pointer over agenda rows */
    const followers = $$('.dates-wrap').map((wrap) => {
      const poster = $('.poster', wrap);
      if (!poster) return null;
      const f = { wrap, poster, px: 0, py: 0, tx: 0, ty: 0 };
      const art = $('.art', poster);
      const set = (key, value) => {
        const el = $(`[data-p="${key}"]`, poster);
        if (el) el.textContent = value;
      };
      wrap.addEventListener('pointermove', (e) => {
        const r = wrap.getBoundingClientRect();
        f.tx = e.clientX - r.left;
        f.ty = e.clientY - r.top;
      });
      $$('.row', wrap).forEach((row) => row.addEventListener('pointerenter', () => {
        poster.dataset.v = row.dataset.v || '0';
        set('d', $('.d b', row).textContent);
        set('m', $('.d span', row).innerText.replace(/\n/g, ' · '));
        set('t', $('h3', row).textContent);
        set('v', $('.v span', row).textContent);
        set('tag', $('.tag', row).textContent);
        const src = row.dataset.img;
        poster.classList.toggle('has-img', Boolean(src));
        art.innerHTML = '';
        if (src) {
          const im = new Image();
          im.alt = '';
          im.src = src;
          art.append(im);
        }
        poster.classList.add('on');
      }));
      wrap.addEventListener('pointerleave', () => poster.classList.remove('on'));
      return f;
    }).filter(Boolean);

    /* magnetic button */
    closeRings();
    $$('.magnet').forEach((mag) => {
      mag.addEventListener('pointermove', (e) => {
        const r = mag.getBoundingClientRect();
        mag.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.3}px,${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      mag.addEventListener('pointerleave', () => {
        mag.style.transform = '';
      });
    });

    /* mobile menu */
    const burger = $('.burger');
    const menu = $('#menu');
    let closeMenu = null;
    if (burger && menu) {
      closeMenu = () => {
        menu.hidden = true;
        burger.setAttribute('aria-expanded', 'false');
        d.body.style.overflow = '';
        burger.focus();
      };
      burger.addEventListener('click', () => {
        menu.hidden = false;
        burger.setAttribute('aria-expanded', 'true');
        d.body.style.overflow = 'hidden';
        $('nav a', menu).focus();
      });
      $('.close', menu).addEventListener('click', closeMenu);
    }

    /* share: native sheet on phones, copy the link elsewhere */
    $$('[data-share]').forEach((btn) => btn.addEventListener('click', async () => {
      const url = btn.dataset.share || location.href;
      const title = btn.dataset.title || d.title;
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        try {
          await navigator.share({ title, url });
          return;
        } catch (error) {
          if (error && error.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        toast('Link copiado ✺');
      } catch {
        prompt('Copie o link:', url);
      }
    }));

    /* month chips on the home agenda */
    $$('.months [data-month]').forEach((chip, i, all) => chip.addEventListener('click', () => {
      all.forEach((c) => c.classList.toggle('on', c === chip));
      $$('#agenda li[data-month]').forEach((li) => {
        li.hidden = li.dataset.month !== chip.dataset.month;
      });
    }));
    const firstMonth = $('.months [data-month]');
    if (firstMonth) firstMonth.click();

    /* filters (event types, the areas of artists and interviews, the agenda's and the Radar's
       cities): an item carries its own in data-cats (every one, and shows under each), or in
       data-<key> for a group with a data-key (data-region). With two groups (the agenda's type
       and city), it shows when it fits both, and .flt-none says when nothing does. On the
       Radar, a place picked swaps the page (data-unfiltered) for that place's cards
       (data-filtered). */
    $$('.chips').forEach((group) => {
      const scope = (group.closest('.flt') || group).parentElement;
      group.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-filter]');
        if (!chip) return;
        $$('[data-filter]', group).forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
        const picks = $$('.chips', scope)
          .map((g) => [g.dataset.key || 'cats', ($('[data-filter][aria-pressed="true"]', g) || {}).dataset?.filter || ''])
          .filter(([, key]) => key);
        $$('[data-cats],[data-region]', scope).forEach((el) => {
          if (el.closest('.past-list')) return;
          el.hidden = picks.some(([attr, key]) => attr in el.dataset && !el.dataset[attr].split(' ').includes(key));
        });
        const blocks = $$('.month-block', scope);
        blocks.forEach((block) => {
          block.hidden = !$$('[data-cats]', block).some((el) => !el.hidden);
        });
        const none = $('.flt-none', scope);
        if (none) none.hidden = blocks.some((block) => !block.hidden);
        $$('[data-unfiltered]', scope).forEach((el) => { el.hidden = picks.length > 0; });
        $$('[data-filtered]', scope).forEach((el) => { el.hidden = !picks.length; });
      });
    });

    /* agenda calendar: month navigation */
    const cal = $('[data-calendar]');
    const dataEl = $('#agenda-data');
    if (cal && dataEl) {
      const events = JSON.parse(dataEl.textContent || '[]');
      const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
      const months = [...new Set(events.map((e) => e.d.slice(0, 7)).concat(today.slice(0, 7)))].sort();
      let current = today.slice(0, 7);
      const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const render = () => {
        const [y, m] = current.split('-').map(Number);
        const first = new Date(y, m - 1, 1).getDay();
        const days = new Date(y, m, 0).getDate();
        const byDay = {};
        events.filter((e) => e.d.startsWith(current)).forEach((e) => {
          const day = +e.d.slice(8);
          (byDay[day] = byDay[day] || []).push(e);
        });
        const cells = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((w) => `<i>${w}</i>`);
        for (let i = 0; i < first; i += 1) cells.push('<span aria-hidden="true"></span>');
        for (let day = 1; day <= days; day += 1) {
          const iso = `${current}-${pad(day)}`;
          const evs = byDay[day];
          const cls = [evs ? 'ev' : '', iso === today ? 'today' : ''].filter(Boolean).join(' ');
          if (evs) {
            const onPage = d.getElementById(`ev-${evs[0].id}`);
            const target = onPage && !onPage.closest('[hidden]') ? `#ev-${evs[0].id}` : `${root()}agenda/${evs[0].id}/`;
            const label = `${day} de ${MONTHS[m - 1]}: ${evs.map((e) => e.t).join(', ')}`;
            cells.push(`<a class="${cls}" href="${esc(target)}" title="${esc(label)}" aria-label="${esc(label)}">${day}</a>`);
          } else {
            cells.push(`<span${cls ? ` class="${cls}"` : ''}>${day}</span>`);
          }
        }
        $('.cal-h b', cal).textContent = MONTHS[m - 1];
        $('.cal-h span', cal).textContent = y;
        $('.cal-g', cal).innerHTML = cells.join('');
        const idx = months.indexOf(current);
        $('[data-cal="-1"]', cal).disabled = idx <= 0;
        $('[data-cal="1"]', cal).disabled = idx >= months.length - 1;
      };
      cal.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-cal]');
        if (btn) {
          const idx = months.indexOf(current) + Number(btn.dataset.cal);
          if (months[idx]) {
            current = months[idx];
            render();
          }
          return;
        }
        const link = e.target.closest('.cal-g a[href^="#"]');
        if (link) {
          const target = d.getElementById(link.getAttribute('href').slice(1));
          if (target) {
            e.preventDefault();
            const details = target.closest('details');
            if (details) details.open = true;
            target.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
            target.animate([{ background: 'rgba(238,60,35,0)' }, { background: 'rgba(238,60,35,.25)' }, { background: 'rgba(238,60,35,0)' }], { duration: 1400 });
          }
        }
      });
      render();
    }

    /* the editors' shortcut, only for people who saved a token in the admin: a pencil button
       that opens "Editar esta página" (on pages that can be edited) and "Admin" */
    $$('.fab').forEach((el) => el.remove());
    let token = null;
    try {
      token = localStorage.getItem('llamalab:token');
    } catch {
      token = null;
    }
    let closeFab = null;
    if (token && !html.hasAttribute('data-preview')) {
      const fab = d.createElement('div');
      fab.className = 'fab';
      const btn = d.createElement('button');
      btn.className = 'fab-btn';
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', 'fab-menu');
      btn.setAttribute('aria-label', 'Atalhos da equipe');
      btn.innerHTML = ICON_PEN.replace('<svg', '<svg class="pen"') + ICON_X;
      const list = d.createElement('div');
      list.className = 'fab-menu';
      list.id = 'fab-menu';
      list.hidden = true;
      const link = (href, icon, label, cls) => {
        const a = d.createElement('a');
        a.href = href;
        if (cls) a.className = cls;
        a.innerHTML = icon;
        a.append(` ${label}`);
        list.append(a);
      };
      const edit = html.dataset.edit;
      if (edit) link(`${root()}admin#/${edit}`, ICON_PEN, 'Editar esta página', 'edit');
      link(`${root()}admin`, ICON_GRID, 'Admin');
      fab.append(btn, list);
      d.body.append(fab);
      const set = (open) => {
        fab.classList.toggle('open', open);
        list.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
      };
      closeFab = () => set(false);
      btn.addEventListener('click', () => set(list.hidden));
      // Esc on a shortcut takes the focus back to the pencil, and the document's Esc handler
      // then closes the menu: hidden with it, the shortcut would drop the focus on the page,
      // and the next Tab would start again from the top
      list.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') btn.focus();
      });
    }

    const hero = $('.hero');
    // the seal badges turn only while they're on screen
    const rings = $$('.badge .ring');
    if (rings.length && 'IntersectionObserver' in window) {
      const seen = new IntersectionObserver((entries) => entries.forEach((e) => { e.target.inView = e.isIntersecting; }));
      rings.forEach((ring) => seen.observe(ring));
    }
    page = {
      nav: $('#nav'),
      hero,
      hin: hero && $('.hero-in', hero),
      hl: hero && $('.hero-llama', hero),
      bs: $('#backstage'),
      track: $('#track'),
      bar: $('#bar'),
      rings,
      llama: llamas[0],
      tps,
      unit: tps.map(() => 900),
      measure,
      followers,
      menu,
      closeMenu,
      closeFab,
    };
    if (tps.length) measure();
    if (page.bs && page.track) measureTrack();
    offlineNote();
  }

  mount();
  // the text on curves and the titles' lines are measured again once the fonts are in
  const remeasure = () => {
    if (page.tps.length) page.measure();
    closeRings();
    titleEdges();
  };
  if (d.fonts) {
    d.fonts.ready.then(remeasure);
    d.fonts.addEventListener('loadingdone', remeasure);
  }
  // the ribbons' letters change size at the phone breakpoint (site.css), e.g. when a phone turns
  matchMedia('(max-width: 760px)').addEventListener('change', () => page.tps.length && page.measure());
  d.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (page.menu && !page.menu.hidden) page.closeMenu();
    if (page.closeFab) page.closeFab();
  });
  // a tap anywhere but the editors' shortcut closes it
  d.addEventListener('click', (e) => {
    if (page.closeFab && !e.target.closest('.fab')) page.closeFab();
  });

  /* headbang while scrolling */
  let bangTimer;
  const bang = () => {
    const main = page.llama;
    if (!main) return;
    main.classList.add('bang');
    clearTimeout(bangTimer);
    bangTimer = setTimeout(() => {
      if (!main.matches(':hover')) main.classList.remove('bang');
    }, 650);
  };

  /* one animation loop. It only writes to the page when a value changed: rewriting the
     same style or attribute every frame still costs phones a redraw. And it sleeps when
     nothing moves, woken by scrolling, the pointer and resizing, so a still page costs
     the phone nothing. */
  let lastY = -1; // read in the first frame: reading it while the page loads forces a layout
  let vel = 0;
  let rot = 0;
  let lastT = 0;
  let drift = 0; // seconds the ribbons have flowed; they stand still in lite mode
  let raf = 0;
  let odd = false;
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const frame = (t) => {
    raf = 0;
    const { nav, hero, hin, hl, bs, track, bar, rings, tps, unit, followers } = page;
    const y = scrollY;
    if (lastY < 0) lastY = y;
    const dy = y - lastY;
    lastY = y;
    // Pinned, the home stage is gone once the page has covered it, a screen down. On a screen too
    // short to pin it (site.css), it scrolls by whole and unshrunk, and is gone once it has left.
    const short = Boolean(hero) && SHORT.matches;
    const gone = short ? hero.offsetHeight : innerHeight;
    // the ribbons flow while the home stage shows, except in lite mode or with reduced motion
    const flowing = Boolean(hero && tps.length && !RM && !lite() && y < gone);
    if (lastT && flowing) drift += Math.min(0.1, (t - lastT) / 1000);
    lastT = t;
    vel += (dy - vel) * 0.12;
    if (Math.abs(dy) > 3) bang();
    if (nav) nav.classList.toggle('scrolled', y > 30);
    const vh = innerHeight;
    if (hero) {
      const hp = Math.min(1, y / gone);
      const value = `${hp.toFixed(4)}${short ? ' short' : ''}`;
      if (value !== page.hp) {
        page.hp = value;
        // Without CSS scroll animations, shrink and dim the stage from here. Writing the
        // two elements' own styles (not a variable the whole stage inherits) keeps it cheap.
        if (!SCROLL_FX && !RM) {
          const fx = short ? 0 : hp;
          hin.style.transform = `scale(${(1 - fx * 0.1).toFixed(4)}) translateY(${(-fx * 4).toFixed(2)}%)`;
          hin.style.opacity = (1 - fx * 0.85).toFixed(3);
          if (hl) hl.style.transform = `translateX(-50%) translateY(${(fx * 12).toFixed(2)}%)`;
        }
        hero.classList.toggle('off', hp >= 1);
      }
      // The ribbons flow by themselves and with the scroll; in lite mode only with the
      // scroll, so nothing is redrawn while the page is still.
      // Phones redraw them every other frame: they move slowly, and it halves the cost.
      const key = `${drift.toFixed(3)}|${y}`;
      if (hp < 1 && !RM && key !== page.ribbonKey && (!TOUCH || (odd = !odd))) {
        page.ribbonKey = key;
        tps.forEach((tp, i) => {
          const u = unit[i] || 900;
          const off = ((drift * (i ? 38 : 55)) + y * 0.5) % u;
          tp.setAttribute('startOffset', i ? (off - u).toFixed(1) : (-off).toFixed(1));
        });
      }
    }
    if (bs && track) {
      if (page.trackSize !== `${innerWidth}x${vh}`) measureTrack();
      if (page.pinned) {
        const { run, pause } = page.pinned;
        const span = run / PIN.pace;
        // how far the track has run, 0 to 1 (all of it when the screen holds it whole)
        const p = span ? Math.min(1, Math.max(0, (-bs.getBoundingClientRect().top - pause) / span)) : 1;
        track.style.transform = `translate3d(${(-p * run).toFixed(1)}px,0,0)`;
        if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
      }
    }
    if (rings.length && !RM) {
      // a slow turn, faster while scrolling; in lite mode only while scrolling
      const step = (lite() ? 0 : 0.25) + Math.min(6, Math.abs(vel) * 0.25);
      if (step > 0.01) {
        rot += step;
        rings.forEach((ring) => {
          if (ring.inView !== false) ring.style.transform = `rotate(${rot.toFixed(2)}deg)`;
        });
      }
    }
    let following = false;
    for (const f of followers) {
      if (!f.poster.classList.contains('on')) continue;
      f.px += (f.tx - f.px) * 0.14;
      f.py += (f.ty - f.py) * 0.14;
      f.poster.style.transform = `translate(${(f.px + 30).toFixed(1)}px,${(f.py - 165).toFixed(1)}px) rotate(${((f.tx - f.px) * 0.06).toFixed(2)}deg)`;
      if (Math.abs(f.tx - f.px) > 0.3 || Math.abs(f.ty - f.py) > 0.3) following = true;
    }
    const turning = rings.length && !RM && rings.some((r) => r.inView !== false) && (!lite() || Math.abs(vel) > 0.05);
    if (flowing || dy || Math.abs(vel) > 0.05 || following || turning) wake();
  };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  addEventListener('resize', countStrips);
  addEventListener('resize', titleEdges);
  d.addEventListener('pointermove', wake, { passive: true });
  wake();

  /* Offline: the service worker (sw.js, built from src/sw.js) keeps the base files and the
     pages and images opened along the way. ?sw=off in the address removes it and what it
     saved, in this browser, until ?sw=on. */
  const SW_KEY = 'llamalab:sw';
  (() => {
    if (!('serviceWorker' in navigator) || html.hasAttribute('data-preview')) return;
    let off = false;
    try {
      const m = /[?&]sw=(on|off)\b/.exec(location.search);
      if (m && m[1] === 'off') localStorage.setItem(SW_KEY, 'off');
      if (m && m[1] === 'on') localStorage.removeItem(SW_KEY);
      off = localStorage.getItem(SW_KEY) === 'off';
    } catch { /* storage blocked: keep the worker */ }
    if (off) {
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      if (window.caches) caches.keys().then((names) => names.filter((n) => n.startsWith('llamalab-')).forEach((n) => caches.delete(n)));
      return;
    }
    // A page that loaded before the worker ran (the first visit) tells it about itself and its
    // images, so the page someone arrived on stays readable too.
    const arrived = !navigator.serviceWorker.controller;
    const register = () => navigator.serviceWorker.register(`${root()}sw.js`)
      .then(() => arrived && navigator.serviceWorker.ready)
      .then((reg) => {
        if (!reg || !reg.active) return;
        const images = $$('img').filter((im) => im.complete && im.naturalWidth).map((im) => im.currentSrc || im.src);
        // and the ones the CSS asked for: the paper of Contrate's posters
        const painted = performance.getEntriesByType('resource').filter((e) => e.initiatorType === 'css' && /\.webp$/.test(e.name)).map((e) => e.name);
        reg.active.postMessage({ type: 'seen', urls: [location.href, ...painted, ...images] });
      })
      .catch(() => { /* no offline copy: the site works as before */ });
    if (d.readyState === 'complete') register();
    else addEventListener('load', register, { once: true });

    // The installed app keeps the whole site, every page and image, and the worker keeps it
    // current at each deploy. Asked once per launch, and right after installing (Android).
    const keepSite = () => navigator.serviceWorker.ready
      .then((reg) => reg.active && reg.active.postMessage({ type: 'keep', pack: 'site' }))
      .catch(() => { /* only what was opened stays */ });
    try {
      if (installed() && !sessionStorage.getItem('llamalab:kept')) {
        sessionStorage.setItem('llamalab:kept', '1');
        keepSite();
      }
    } catch {
      if (installed()) keepSite();
    }
    addEventListener('appinstalled', keepSite);
  })();

  /* From page to page without reloading, once the radio is on (radio.js adds radio-on
     to <html> when Spotify's player exists), so the music keeps going. The new page's
     content (#pagina), nav and menu replace the current ones; the radio stays where it
     is, and so does the nav's play/pause, which moves into the new nav. Anything that
     isn't a page of the site (other sites, files, the admin) loads as usual, and so does
     any page that fails to load this way. */
  const live = () => html.classList.contains('radio-on');

  function sitePage(a, e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return null;
    if (!url.pathname.startsWith(new URL(root(), location.href).pathname)) return null;
    if (!/\/$|\.html$/.test(url.pathname)) return null;
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return null;
    return url;
  }

  // The head's own links (icon, feed…) are relative, and browsers read some of them again
  // as soon as the address changes, before the new page arrives: make them absolute.
  const HEAD_LINKS = 'link[rel="icon"],link[rel="apple-touch-icon"],link[rel="manifest"],link[rel="alternate"],link[rel="canonical"]';
  const pinHead = () => $$(HEAD_LINKS).forEach((link) => link.setAttribute('href', link.href));

  let loading = null;
  async function go(url, { push = true, y = 0 } = {}) {
    pinHead();
    if (loading) loading.abort();
    const ctrl = new AbortController();
    loading = ctrl;
    let doc;
    try {
      const res = await fetch(url.href, { signal: ctrl.signal, headers: { Accept: 'text/html' } });
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
      if (!(res.headers.get('content-type') || '').includes('text/html')) throw new Error('not a page');
      doc = new DOMParser().parseFromString(await res.text(), 'text/html');
      if (res.redirected && res.url) {
        // e.g. a folder without its final slash: the address must be the page's real one
        const hash = url.hash;
        url = new URL(res.url);
        url.hash = hash;
      }
    } catch (error) {
      if (error.name !== 'AbortError') location.assign(url.href);
      return;
    }
    if (ctrl !== loading) return;
    loading = null;
    const next = doc.getElementById('pagina');
    if (!next) {
      location.assign(url.href);
      return;
    }
    if (push) {
      history.replaceState({ ...history.state, ll: true, y: scrollY }, '');
      history.pushState({ ll: true, y: 0 }, '', url.href);
    }

    // the description, canonical and head links come from the new page (the stylesheets
    // and scripts stay: they're already loaded and the same everywhere)
    d.title = doc.title;
    for (const sel of ['meta[name="description"]', ...HEAD_LINKS.split(',')]) {
      const mine = $(sel);
      const theirs = doc.querySelector(sel);
      if (mine && theirs) mine.replaceWith(d.importNode(theirs, true));
    }
    pinHead();
    for (const attr of ['data-root', 'data-edit']) {
      const v = doc.documentElement.getAttribute(attr);
      if (v === null) html.removeAttribute(attr);
      else html.setAttribute(attr, v);
    }
    d.body.className = doc.body.className;
    d.body.style.overflow = '';

    const som = $('#nav .som');
    const nav = d.importNode(doc.getElementById('nav'), true);
    const slot = $('.som', nav);
    if (som && slot) slot.replaceWith(som);
    $('#nav').replaceWith(nav);
    $('#menu').replaceWith(d.importNode(doc.getElementById('menu'), true));
    $('#pagina').replaceWith(d.importNode(next, true));
    mount();
    wake();

    const target = url.hash && d.getElementById(decodeURIComponent(url.hash.slice(1)));
    if (target) {
      // :target doesn't follow pushState: .hit stands in for it, set first so the part is where
      // it stays when it's scrolled to (site.css)
      target.classList.add('hit');
      target.scrollIntoView();
    } else scrollTo(0, y);
    lastY = scrollY;
    // focus at the top of the new page, unless the address opened a photo: the viewer has it
    const main = $('#conteudo');
    if (main && !viewerOpen()) {
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
    }
  }

  d.addEventListener('click', (e) => {
    if (!live()) return;
    const a = e.target.closest('a[href]');
    const url = a && sitePage(a, e);
    if (!url) return;
    e.preventDefault();
    go(url, { push: url.href !== location.href });
  });
  addEventListener('popstate', (e) => {
    // the back button closes the photo viewer, and stays on the page
    if (vw.closing) {
      vw.closing = false;
      return;
    }
    if (viewerOpen()) {
      // the step the viewer added: only the viewer closes; one opened by the address (a link to
      // a photo, which may have swapped the page in): the page goes back too
      const own = vw.pushed;
      closeViewer({ fromHistory: true });
      if (own) return;
    }
    if (e.state && e.state.vw) return;
    if (e.state && e.state.ll) go(new URL(location.href), { push: false, y: e.state.y || 0 });
  });
  if ('scrollRestoration' in history) {
    new MutationObserver(() => {
      if (live()) history.scrollRestoration = 'manual';
    }).observe(html, { attributes: true, attributeFilter: ['class'] });
  }
})();
