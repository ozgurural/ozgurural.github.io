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

  /* ------------------------------------------------------------------ motion
     Whatever moves by itself stops with one press and starts again with another: the
     opening of the home page (route.js listens to motionchange), the scenes of its
     agenda and, on a touch screen, the cards. data-motion on the document says so. */
  var root = document.documentElement;
  var moving = function () { return root.getAttribute('data-motion') !== 'off'; };
  var setMotion = function (on) {
    if (on) root.removeAttribute('data-motion'); else root.setAttribute('data-motion', 'off');
    window.dispatchEvent(new Event('motionchange'));
  };
  var MOTION = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="is-pause" d="M8 6h2.6v12H8zM13.4 6H16v12h-2.6z"/><path class="is-play" d="M8.8 5.8v12.4L18.4 12z"/></svg>';
  var sayMotion = function (button, on) { button.setAttribute('aria-label', on ? 'Pause the motion' : 'Play'); };
  all('.ep-scene__more .ep-motion').forEach(function (button) {
    button.innerHTML = MOTION;
    button.addEventListener('click', function () { setMotion(!moving()); });
    var say = function () { sayMotion(button, moving()); };
    window.addEventListener('motionchange', say);
    say();
  });

  /* ----------------------------------------------------------- film previews
     A silent clip of four seconds that begins and ends on its picture, so it goes
     round without a seam. A card plays it wherever the pointer rests on it, or while
     the keyboard is on its link; in the list of papers only the picture does, so that
     nothing moves beside a paragraph being read. A pointer passing over fetches
     nothing: it has to stay for a moment.
     The scenes of the agenda and the leading card (data-preview="self"), and every card
     where there is no pointer to rest, move by themselves: the one nearest to the middle
     of the window, for as long as it is there, and never two at a time. A visitor who
     asked for less motion or less data, and a phone that saves its battery, start one
     with its button. */
  var saveData = navigator.connection && navigator.connection.saveData;
  var pointer = window.matchMedia('(hover: hover)').matches;
  var held = reducedMotion.matches || !!saveData;             // no clip starts by itself
  var clips = all('[data-preview]').map(function (media) {
    return { media: media, video: media.querySelector('.media__preview'), self: !pointer || media.getAttribute('data-preview') === 'self' };
  }).filter(function (clip) { return clip.video; });
  var turn = null, pointed = null, chosen = null, seen = [];  // what plays, what the pointer is on, what a button started, what is in the window
  var hold = function (clip) {                                // stops where it is
    clip.video.pause();
    clip.media.classList.remove('is-moving');
    if (clip.button) sayMotion(clip.button, false);
  };
  var rest = function (clip) {                                // and goes back to its picture
    hold(clip);
    clip.media.classList.remove('is-previewing');
    try { clip.video.currentTime = 0; } catch (error) {}
  };
  var play = function (clip) {
    clip.video.play().then(function () {
      if (turn !== clip) return;
      clip.media.classList.add('is-previewing', 'is-moving');
      if (clip.button) sayMotion(clip.button, true);
    }, function (error) {
      if (turn === clip && error.name === 'NotAllowedError') { turn = null; held = true; }
    });
  };
  var choose = function () {
    var best = pointed || chosen, middle = window.innerHeight / 2, least = 1e9;
    if (best && best.self && !moving()) best = null;
    if (!best && moving() && !held) seen.forEach(function (clip) {
      var box = clip.media.getBoundingClientRect(), far = Math.abs(box.top + box.height / 2 - middle) - (clip === turn ? 60 : 0);
      if (far < least) { least = far; best = clip; }
    });
    if (best === turn) return;
    if (turn) (moving() ? rest : hold)(turn);
    turn = best;
    if (!turn) return;
    clips.forEach(function (clip) { if (clip !== turn && clip.media.classList.contains('is-previewing')) rest(clip); });
    play(turn);
  };
  window.addEventListener('motionchange', choose);

  clips.forEach(function (clip) {
    if (!clip.media.closest('a')) {                           // a card is a link, and a link holds no button
      clip.button = make('button', { type: 'button', 'class': 'ep-motion' }, MOTION);
      sayMotion(clip.button, false);
      clip.button.addEventListener('click', function () {
        if (clip.media.classList.contains('is-moving')) { chosen = null; setMotion(false); return; }
        chosen = clip;
        if (moving()) choose(); else setMotion(true);
      });
      clip.media.appendChild(clip.button);
    }
    if (reducedMotion.matches || saveData || !pointer) return;
    var wait;
    var start = function () { clearTimeout(wait); wait = setTimeout(function () { pointed = clip; choose(); }, 120); };
    var stop = function () { clearTimeout(wait); if (pointed === clip) { pointed = null; choose(); } };
    var card = clip.media.closest('.ep-cards > li') || clip.media;
    card.addEventListener('mouseenter', start);
    card.addEventListener('mouseleave', stop);
    if (clip.button) return;                                  // it is there for the keyboard
    card.addEventListener('focusin', start);
    card.addEventListener('focusout', function (event) { if (!card.contains(event.relatedTarget)) stop(); });
  });
  if ('IntersectionObserver' in window) {
    var arrivals = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var clip = clips.filter(function (each) { return each.media === entry.target; })[0], share = entry.intersectionRatio, at = seen.indexOf(clip);
        if (share > 0 && moving() && !held) clip.video.preload = 'auto';
        if (share >= 0.6 && at < 0) seen.push(clip);
        if (share < 0.35) {
          if (at >= 0) seen.splice(at, 1);
          if (chosen === clip) chosen = null;
          if (turn !== clip && clip.media.classList.contains('is-previewing')) rest(clip);
        }
      });
      choose();
    }, { threshold: [0, 0.35, 0.6] });
    clips.forEach(function (clip) { if (clip.self) arrivals.observe(clip.media); });
    var soon;
    window.addEventListener('scroll', function () { if (seen.length > 1 && !soon) soon = setTimeout(function () { soon = 0; choose(); }, 150); }, { passive: true });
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
