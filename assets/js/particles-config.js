document.addEventListener("DOMContentLoaded", function () {
  // Fail silently if the vendored bundle didn't load. For reduced-motion users
  // keep the constellation but freeze it: a static texture respects the
  // preference without losing the visual identity.
  if (typeof tsParticles === "undefined") return;
  // Shared config renders one identical field on #tsparticles across every
  // page, including the home page.
  if (typeof window.buildParticleOptions !== "function") return;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // tsParticles 4.x API: register the full preset with the loader, then load
  // from a single params object. The loader global is resolved defensively
  // (window.loadFull in the bundle build) and skipped when absent.
  var boot = function (stage) { window.__particlesBoot = stage; };
  boot("requested");
  var start = async function () {
    var loader = typeof loadFull === "function" ? loadFull
      : (window.tsParticles && tsParticles.loadFull);
    boot(typeof loader === "function" ? "loader-found" : "loader-missing");
    if (typeof loader === "function") await loader(tsParticles);
    return tsParticles.load({
      id: "tsparticles",
      options: window.buildParticleOptions(reduced),
    });
  };
  var loaded;
  try {
    loaded = start();
  } catch (e) {
    boot("failed: " + (e && e.message ? e.message : String(e)));
    return;
  }
  if (!loaded || typeof loaded.then !== "function") { boot("failed: load() returned no promise"); return; }

  loaded.then(function (container) {
    boot(container ? "ready" : "failed: load() resolved without a container");
    // If #tsparticles has no size when the engine initialises, tsParticles
    // builds a 0x0 canvas holding zero particles and never recovers by itself:
    // the box growing does not bring it back and neither does a window resize,
    // only an explicit refresh. That state looks exactly like a frozen
    // background, because there is nothing on the canvas to animate. It
    // happens whenever layout is not ready at DOMContentLoaded: a page opened
    // in a background tab, a restored session, a bfcache navigation.
    //
    // So watch for the box acquiring a size and repair once. Several signals
    // are used because no single one is reliable: ResizeObserver callbacks are
    // delivered with the frame, so a tab that never renders never fires one.
    if (!container) return;
    var host = document.getElementById("tsparticles");
    if (!host) return;

    var done = false;
    var tries = 0;
    function healthy() {
      var size = container.canvas && container.canvas.size;
      return !!(size && size.width > 0 && size.height > 0);
    }
    function repairIfCollapsed() {
      if (done || container.destroyed) return;
      var box = host.getBoundingClientRect();
      if (box.width < 1 || box.height < 1) return;            // no size yet, wait
      if (healthy()) { done = true; return; }
      if (tries >= 6) return;                                 // stop rather than spin
      tries++;
      // refresh() is async, and it can land before layout and come back to the
      // same 0x0. Marking the repair done without checking is what left the
      // field dead for good: one refresh was attempted, it did not take, and
      // the listeners below were never even wired because done was already set.
      var r = container.refresh();
      var verify = function () {
        if (healthy()) done = true;
        else setTimeout(repairIfCollapsed, 200);
      };
      if (r && typeof r.then === "function") r.then(verify, verify);
      else verify();
    }

    repairIfCollapsed();
    if (done) return;

    if (typeof ResizeObserver !== "undefined") {
      var ro = new ResizeObserver(function () {
        repairIfCollapsed();
        if (done) ro.disconnect();
      });
      ro.observe(host);
    }
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) repairIfCollapsed();
    });
    window.addEventListener("pageshow", repairIfCollapsed);
    window.addEventListener("resize", repairIfCollapsed);
  }, function (error) {
    // A rejected load (bundle present but engine refused) degrades to no
    // background, the same end state as a failed bundle download.
    boot("failed: " + (error && error.message ? error.message : String(error)));
  });
});
