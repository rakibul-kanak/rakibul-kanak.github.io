(function () {
  var root = document.documentElement, button = document.getElementById('theme');
  var system = window.matchMedia('(prefers-color-scheme: dark)');
  function isDark() { return root.dataset.theme ? root.dataset.theme === 'dark' : system.matches; }
  function label() { button.textContent = isDark() ? 'Light mode' : 'Dark mode'; }
  button.addEventListener('click', function () {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    label();
  });
  system.addEventListener('change', label);
  label();
})();
// Respect visitors who ask for less motion: show the poster until they press play.
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('video').forEach(function (v) { v.autoplay = false; v.controls = true; v.pause(); });
}
// Draw the highlights when they scroll into view.
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('ink');
  var pen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('on'); pen.unobserve(e.target); }
    });
  });
  document.querySelectorAll('mark, .pubs strong, h1 em, h2 em').forEach(function (n) { pen.observe(n); });
}
// Slide pages in from the side you are moving towards, like switching workspaces.
(function () {
  var links = Array.from(document.querySelectorAll('nav a'));
  var here = links.findIndex(function (a) { return a.hasAttribute('aria-current'); });
  try {
    var last = sessionStorage.getItem('page');
    if (last !== null && here < Number(last)) document.documentElement.style.setProperty('--from', '-60px');
    sessionStorage.setItem('page', here);
  } catch (e) {}
})();
// Items below the first screen pop in when they are scrolled to.
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  var popper = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.remove('wait'); popper.unobserve(e.target); }
    });
  });
  document.querySelectorAll('.item, .interest, .pubs li, .dated dd').forEach(function (n) {
    if (n.getBoundingClientRect().top > window.innerHeight) { n.classList.add('wait'); popper.observe(n); }
  });
}
// Draw a block's highlights again when the mouse enters it, starting with the ones nearest the pointer.
if (window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches && Element.prototype.animate) {
  (function () {
    var BLOCKS = 'main p, main h2, .dated dd, .pubs li';
    var REST = 1200; // ms before the same block can replay
    var played = new WeakMap(), current = null;
    document.addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse') return;
      var block = e.target.closest(BLOCKS);
      if (block === current) return;
      current = block;
      var now = performance.now();
      if (!block || now - (played.get(block) || -REST) < REST) return;
      played.set(block, now);
      block.querySelectorAll('mark, .pubs strong, h1 em, h2 em').forEach(function (n) {
        var r = n.getBoundingClientRect();
        var away = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
        n.animate([{ backgroundSize: '0% 86%' }, { backgroundSize: '100% 86%' }], { duration: 650, delay: Math.min(500, away * .9), easing: 'ease-out', fill: 'backwards' });
      });
    });
  })();
}
