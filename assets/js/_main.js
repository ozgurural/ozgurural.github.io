/* ==========================================================================
   What the site does beyond showing its pages: the folding bar, film previews,
   copy buttons, the reading bar, back to top, image zoom, and full screen for
   a film on an iPhone. One classic deferred script, so no import or export.
   It used to stand on jQuery and two of its plugins, 110 KB for the below;
   anchors are the browser's own now (scroll-behavior and scroll-padding-top
   in _typography.scss).
   ========================================================================== */
(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function all(selector, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(selector)); }
  function make(tag, attributes, html) {
    var el = document.createElement(tag);
    Object.keys(attributes || {}).forEach(function (name) { el.setAttribute(name, attributes[name]); });
    if (html) el.innerHTML = html;
    return el;
  }

  /* ------------------------------------------------------------------ the bar
     Laid out from scratch on every call: every item back in the bar and no menu
     button, and only if that overflows, the button and as few items folded into
     it as it takes. An earlier version remembered the widths it had seen, so a
     bar that would fit whole once the button was gone never got its last item
     back. The bar's height is fixed in CSS (--masthead-h). */
  var nav = document.getElementById('site-nav');
  if (nav) {
    var menuButton = nav.querySelector('button');
    var bar = nav.querySelector('.visible-links');
    var menu = nav.querySelector('.hidden-links');
    var tail = bar.querySelector('.persist.tail');

    var openMenu = function (open) {
      menu.classList.toggle('hidden', !open);
      menuButton.classList.toggle('close', open);
      menuButton.setAttribute('aria-expanded', String(open));
    };
    // the items' own widths: the list stretches to fill the bar, so its box
    // says how much room there is, not how much the items need
    var needed = function () {
      return Array.prototype.reduce.call(bar.children, function (sum, item) { return sum + item.getBoundingClientRect().width; }, 0);
    };
    var layOut = function () {
      nav.classList.add('is-laid-out'); // see .is-laid-out in _components.scss
      while (menu.firstElementChild) bar.insertBefore(menu.firstElementChild, tail);
      menuButton.classList.add('hidden');
      if (needed() <= nav.clientWidth) { openMenu(false); return; }
      menuButton.classList.remove('hidden');
      var room = nav.clientWidth - menuButton.offsetWidth - 12;
      var foldable = all('li:not(.persist)', bar);
      while (needed() > room && foldable.length) menu.insertBefore(foldable.pop(), menu.firstChild);
    };

    menuButton.addEventListener('click', function () { openMenu(menu.classList.contains('hidden')); });
    nav.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape' || menu.classList.contains('hidden')) return;
      openMenu(false);
      menuButton.focus();
    });
    document.addEventListener('click', function (event) { if (!nav.contains(event.target)) openMenu(false); });
    nav.addEventListener('focusout', function () {
      setTimeout(function () { if (!nav.contains(document.activeElement)) openMenu(false); }, 0);
    });
    window.addEventListener('resize', layOut);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layOut); // the face decides which items fit
    layOut();
  }

  /* ----------------------------------------------------------- film previews
     A silent clip of four seconds that begins and ends on its picture, for a visitor
     who has not asked for less motion or less data. A card plays it wherever the
     pointer rests on it, or while the keyboard is on its link; in the list of papers
     only the picture does, so that nothing moves beside a paragraph being read. A
     pointer passing over fetches nothing: it has to stay for a moment.
     The scenes of the research agenda and the leading card (data-preview="once"), and
     every card where there is no pointer to rest, play theirs by themselves: once, when
     the picture has come into the window, one after another and never two at a time. */
  var saveData = navigator.connection && navigator.connection.saveData;
  var pointer = window.matchMedia('(hover: hover)').matches;
  var clips = all('[data-preview]').map(function (media) {
    return { media: media, video: media.querySelector('.media__preview'), arrives: media.getAttribute('data-preview') === 'once', scene: !media.closest('a') };
  }).filter(function (clip) { return clip.video; });
  var turn = null, queue = [];                                // the clip that is playing by itself, and those that wait
  var rest = function (clip) {
    clip.video.pause();
    clip.media.classList.remove('is-previewing');
    try { clip.video.currentTime = 0; } catch (error) {}
    if (turn === clip) { turn = null; next(); }
  };
  var play = function (clip, again) {
    clip.video.loop = again;
    clip.video.play().then(function () { if (clip.over || turn === clip) clip.media.classList.add('is-previewing'); }, function () { if (turn === clip) rest(clip); });
  };
  var next = function () { if (!turn && queue.length) { turn = queue.shift(); play(turn, false); } };
  var forget = function (clip) { queue = queue.filter(function (other) { return other !== clip; }); };

  clips.forEach(function (clip) {
    clip.video.addEventListener('ended', function () { rest(clip); });
    if (clip.scene) {
      var button = make('button', { type: 'button', 'class': 'ep-agenda__again', 'aria-label': 'Play this scene again' },
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4.2 3.6v4.2h4.2"/></svg>');
      button.addEventListener('click', function () {
        var was = turn;
        forget(clip);
        turn = clip;
        if (was && was !== clip) rest(was);
        play(clip, false);
      });
      clip.media.appendChild(button);
    }
    if (reducedMotion.matches || saveData || !pointer) return;
    var wait;
    var start = function () {
      if (clip.over) return;
      clip.over = true;
      wait = setTimeout(function () { forget(clip); if (turn === clip) turn = null; play(clip, true); }, 120);
    };
    var stop = function () { clip.over = false; clearTimeout(wait); if (turn !== clip) rest(clip); next(); };
    var card = clip.media.closest('.ep-cards > li') || clip.media;
    card.addEventListener('mouseenter', start);
    card.addEventListener('mouseleave', stop);
    if (clip.scene) return;                                   // its button is there for the keyboard
    card.addEventListener('focusin', start);
    card.addEventListener('focusout', function (event) { if (!card.contains(event.relatedTarget)) stop(); });
  });
  if (!reducedMotion.matches && !saveData && 'IntersectionObserver' in window) {
    var arrivals = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var clip = clips.filter(function (each) { return each.media === entry.target; })[0], share = entry.intersectionRatio;
        if (share > 0) clip.video.preload = 'auto';
        if (share >= 0.7 && !clip.shown) { clip.shown = true; if (!clip.over) queue.push(clip); }
        if (share < 0.25) { clip.shown = false; forget(clip); if (turn === clip) rest(clip); }
      });
      next();
    }, { threshold: [0, 0.25, 0.7] });
    clips.forEach(function (clip) { if (clip.arrives || !pointer) arrivals.observe(clip.media); });
  }

  /* ------------------------------------------- tables, row by row on a phone */
  all('.page__content > table').forEach(function (table) {
    var names = Array.prototype.map.call(table.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
    if (names.length < 3) return;
    table.classList.add('is-stacked');
    table.querySelectorAll('tbody tr').forEach(function (row) {
      Array.prototype.forEach.call(row.cells, function (cell, i) { cell.setAttribute('data-column', names[i] || ''); });
    });
  });

  /* ------------------------------------------------- copy a listing or BibTeX */
  all('div.highlighter-rouge, .cite-block__code').forEach(function (block) {
    var what = block.classList.contains('cite-block__code') ? 'BibTeX' : 'code';
    var idle = '<i class="fas fa-copy" aria-hidden="true"></i>';
    var button = make('button', { type: 'button', 'class': 'ep-copy-btn', 'aria-label': 'Copy ' + what, title: 'Copy ' + what }, idle);
    var status = make('span', { 'class': 'screen-reader-text', role: 'status' });
    var timer;
    button.addEventListener('click', function () {
      clearTimeout(timer);
      button.disabled = true;
      status.textContent = '';
      Promise.resolve().then(function () {
        if (!navigator.clipboard) throw new Error('Clipboard unavailable');
        return navigator.clipboard.writeText(block.querySelector('code').textContent);
      }).then(function () {
        button.innerHTML = '<i class="fas fa-check" aria-hidden="true"></i>';
        button.classList.add('copied');
        button.setAttribute('aria-label', 'Copied');
        status.textContent = 'Copied.';
      }, function () {
        button.textContent = 'Copy failed';
        button.setAttribute('aria-label', 'Copy failed. Select the text and copy it by hand.');
        status.textContent = 'Could not copy. Select the text and copy it by hand.';
      }).then(function () {
        button.disabled = false;
        timer = setTimeout(function () {
          button.innerHTML = idle;
          button.classList.remove('copied');
          button.setAttribute('aria-label', 'Copy ' + what);
        }, 3000);
      });
    });
    block.prepend(button, status);
  });
  // a listing or table wider than the page scrolls sideways, from the keyboard too
  all('.page__content pre, .page__content > table, .post-diagram').forEach(function (box) {
    if (box.scrollWidth > box.clientWidth + 1 && !box.hasAttribute('tabindex')) box.tabIndex = 0;
  });

  /* ---------------------------------------------- reading bar and back to top */
  var reading = document.querySelector('.page__content') && !document.documentElement.classList.contains('ep-home')
    ? make('div', { 'class': 'ep-progress-bar', 'aria-hidden': 'true' }) : null;
  if (reading) document.body.prepend(reading);
  var toTop = make('button', { type: 'button', 'class': 'ep-back-to-top', tabindex: '-1', 'aria-hidden': 'true', 'aria-label': 'Back to top', title: 'Back to top' },
    '<i class="fas fa-arrow-up" aria-hidden="true"></i>');
  document.body.append(toTop);
  toTop.addEventListener('click', function () {
    var main = document.getElementById('main');
    if (main) main.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
  // Beside the text on a wide screen, the button is always there once the top is
  // far. On a narrower one it stands over the text, so it comes only when the
  // page is scrolled back up, and at the foot of the page.
  var beside = window.matchMedia('(min-width: 1280px)'), lastY = 0, goingUp = false;
  var queued = false;
  function scrolled() {
    queued = false;
    var y = window.scrollY, height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    if (reading) reading.style.transform = 'scaleX(' + (height > 0 ? Math.min(1, Math.max(0, y / height)) : 0) + ')';
    if (Math.abs(y - lastY) > 4) { goingUp = y < lastY; lastY = y; }
    var far = y > 600 && (beside.matches || goingUp || y >= height - 40);
    toTop.classList.toggle('visible', far);
    toTop.tabIndex = far ? 0 : -1;
    toTop.setAttribute('aria-hidden', String(!far));
  }
  window.addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(scrolled); }
  }, { passive: true });
  scrolled();

  /* -------------------------------------------------------------- image zoom
     A native modal dialog makes the page behind it inert and handles Escape.
     Zoom is announced only where it exists. */
  if (typeof HTMLDialogElement !== 'undefined') {
    all('.page__content img').forEach(function (img) {
      if (img.matches('a img, .no-lightbox, [alt=""], [role="button"]') || img.getBoundingClientRect().width < 100) return;
      img.classList.add('ep-zoomable');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-haspopup', 'dialog');
      img.setAttribute('aria-label', 'Enlarge image: ' + (img.alt || 'Figure'));
      img.tabIndex = 0;
      var open = function () {
        var dialog = make('dialog', { 'class': 'ep-lightbox-overlay', 'aria-label': 'Enlarged image' });
        var close = make('button', { type: 'button', 'class': 'ep-lightbox-close', 'aria-label': 'Close enlarged image' }, 'Close');
        var copy = make('img', { 'class': 'ep-lightbox-img', src: img.currentSrc || img.src, alt: img.alt });
        dialog.append(copy, close);
        document.body.append(dialog);
        document.body.classList.add('lightbox-open');
        dialog.addEventListener('close', function () {
          document.body.classList.remove('lightbox-open');
          dialog.remove();
          img.focus({ preventScroll: true });
        });
        close.addEventListener('click', function () { dialog.close(); });
        dialog.addEventListener('click', function (event) { if (event.target === dialog) dialog.close(); });
        dialog.showModal();
        close.focus();
      };
      img.addEventListener('click', open);
      img.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
      });
    });
  }

  /* --------------------------------------------------------- light or dark
     The device decides until the visitor does, at the foot of any page. The head
     has put an earlier choice on the document (setGround, before the first
     paint); here it is made, shown, and followed when another tab makes one or
     the browser brings back a page it had kept. */
  var grounds = all('[data-ground-is]');
  if (grounds.length && window.setGround) {
    var picked = function () { try { return localStorage.getItem('ground') || 'auto'; } catch (e) { return document.documentElement.getAttribute('data-ground') || 'auto'; } };
    var standOn = function (pick) {
      window.setGround(pick);
      grounds.forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-ground-is') === pick)); });
      window.dispatchEvent(new Event('groundchange'));                // the scene and the constellation are drawn in these colours
    };
    grounds.forEach(function (button) {
      button.addEventListener('click', function () {
        var pick = button.getAttribute('data-ground-is');
        try { if (pick === 'auto') localStorage.removeItem('ground'); else localStorage.setItem('ground', pick); } catch (e) { /* kept for this page only */ }
        standOn(pick);
      });
    });
    window.addEventListener('storage', function (event) { if (event.key === 'ground' || event.key === null) standOn(picked()); });
    window.addEventListener('pageshow', function (event) { if (event.persisted) standOn(picked()); });
    document.addEventListener('prerenderingchange', function () { standOn(picked()); });
    grounds[0].parentNode.hidden = false;
    standOn(picked());
  }

  /* --------------------------------------------- a film asks for full screen
     Where the browser has none for it (iPhone Safari gives that only to a
     <video>), the film's frame is lifted over the page, the way a video player
     fills the screen, and put back when the film asks again. Same origin only; a
     film embedded on another site opens on its own page instead. See
     assets/js/cinema/engine.js. */
  window.addEventListener('message', function (event) {
    if (event.origin !== location.origin || !event.data || event.data.type !== 'cinema:fullscreen') return;
    all('iframe').forEach(function (frame) {
      if (frame.contentWindow !== event.source) return;
      (frame.closest('.lab-film__frame') || frame).classList.toggle('is-pseudo-fs', !!event.data.on);
      document.documentElement.classList.toggle('cin-fs-lock', !!event.data.on);
    });
  });
})();
