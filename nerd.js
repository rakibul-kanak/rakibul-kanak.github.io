// Optional Hyprland-style mode: >_ button, workspace keys, and the About section as a terminal.
(function () {
  var root = document.documentElement;
  var wide = window.matchMedia('(min-width: 50.01rem)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pages = ['index', 'research', 'publications', 'teaching', 'cv'];
  var links = Array.from(document.querySelectorAll('nav a'));
  var here = links.findIndex(function (a) { return a.hasAttribute('aria-current'); });

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function isOn() { return root.dataset.mode === 'nerd'; }
  function go(i) { location.href = pages[(i + pages.length) % pages.length] + '.html'; }

  // Start the background where the last page left it (24 s and 32 s loops, there and back, repeat every 192 s).
  root.style.setProperty('--sync', -(Date.now() / 1000 % 192) + 's');

  // Button in the sidebar
  var toggle = el('button');
  toggle.id = 'nerd';
  toggle.type = 'button';
  document.getElementById('theme').after(toggle);

  // Clock on the right side of the bar
  var clock = el('div', 'bar-right');
  document.body.append(clock);

  // The About section as a terminal (Home only)
  var shell = here === 0 ? makeShell(document.querySelector('main section')) : null;

  function makeShell(box) {
    var COMMAND = 'cat about.txt', TYPE = 90, PRINT = 6000; // ms per typed letter, ms for the whole text
    var text = Array.from(box.querySelectorAll('p'));
    var typed = el('div', 'shell-only shell-cmd'), log = el('div', 'shell-only shell-log');
    var form = el('form', 'shell-only shell-line'), input = el('input');
    var past = [], pastAt = 0, stopPrinting = null;

    box.classList.add('shell');
    typed.setAttribute('aria-hidden', 'true');
    log.setAttribute('role', 'log');
    input.setAttribute('aria-label', 'Terminal command');
    input.placeholder = 'type help';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('autocapitalize', 'off');
    form.append(el('span', '', '~ ❯'), input);
    text[0].before(typed);
    box.append(log, form);
    typed.textContent = '~ ❯ ' + COMMAND;

    // Type the command, then print the real paragraphs with their links and highlights.
    function printAbout() {
      finish();
      log.textContent = '';
      box.classList.remove('cleared');
      if (still.matches) return;
      var nodes = [], total = 0, start = null, frame;
      text.forEach(function (p) {
        var walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          nodes.push({ node: walker.currentNode, full: walker.currentNode.data, from: total });
          total += walker.currentNode.data.length;
        }
      });
      box.style.minHeight = box.offsetHeight + 'px'; // keep the page below from jumping
      box.classList.add('printing');
      nodes.forEach(function (n) { n.node.data = ''; });
      typed.textContent = '~ ❯ ';
      stopPrinting = function () {
        cancelAnimationFrame(frame);
        nodes.forEach(function (n) { n.node.data = n.full; });
        typed.textContent = '~ ❯ ' + COMMAND;
        box.classList.remove('printing');
        box.style.minHeight = '';
        stopPrinting = null;
      };
      function step(now) {
        if (start === null) start = now;
        var t = now - start - 400; // let the window slide in first
        typed.textContent = '~ ❯ ' + COMMAND.slice(0, Math.max(0, Math.floor(t / TYPE)));
        var shown = Math.floor((t - COMMAND.length * TYPE - 250) / PRINT * total);
        if (shown >= total) return stopPrinting();
        if (shown > 0) nodes.forEach(function (n) {
          var part = n.full.slice(0, Math.max(0, shown - n.from));
          if (part.length !== n.node.data.length) n.node.data = part;
        });
        frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    }
    function finish() { if (stopPrinting) stopPrinting(); }

    function print(line, cls) {
      log.append(el('div', cls, line));
      log.scrollTop = log.scrollHeight;
    }
    // Read text from the real pages, so the terminal never goes out of date.
    function show(page, selector) {
      fetch(page + '.html').then(function (r) {
        if (!r.ok) throw new Error();
        return r.text();
      }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        doc.querySelectorAll(selector).forEach(function (n) {
          print('• ' + n.textContent.replace(/\s+/g, ' ').trim());
        });
      }).catch(function () { print('could not read ' + page + '.html'); });
    }

    var commands = {
      help: function () {
        print('cat about.txt     print this section again\ncat news.txt      what is new\nls                list pages\nls publications   list papers\nopen <page>       go to a page, e.g. open cv\nfastfetch         about this machine\nclear             clear the terminal\nexit              leave nerd mode\n\nKeys: 1-5 pages, h/l previous/next, j/k scroll, ` type here, Esc stop typing');
      },
      fastfetch: function () {
        print('        ||\n        ||   laser\n        \\/\n ____  ~~~~  ____\n|    \\ melt /    |\n|     \\____/     |\n|________________|', 'shell-art');
        print('kanak@asu\n---------\nHost      Arizona State University\nKernel    PhD, Manufacturing Engineering\nWM        Hyprland (CSS edition)\nSolvers   PHOENIX, OpenFOAM, ANSYS Fluent\nLanguages Python, C, MATLAB, LaTeX\nAudio     drums');
      },
      ls: function (arg) {
        if (/^publications\/?$/.test(arg)) show('publications', '.pubs li');
        else if (arg) print("ls: cannot access '" + arg + "': No such file or directory");
        else print('about.txt  news.txt  research/  publications/  teaching/  cv');
      },
      cat: function (arg) {
        if (arg === 'about.txt') printAbout();
        else if (arg === 'news.txt') show('index', 'main section:nth-of-type(3) dd');
        else print(arg ? 'cat: ' + arg + ': No such file or directory' : 'meow');
      },
      open: function (arg) {
        var i = pages.indexOf(arg === 'home' ? 'index' : arg.replace(/\/$/, ''));
        if (i < 0) print('usage: open home | research | publications | teaching | cv');
        else go(i);
      },
      sudo: function () { print('kanak is not in the sudoers file. This incident will be reported to my advisor.'); },
      clear: function () { log.textContent = ''; box.classList.add('cleared'); },
      exit: function () { setMode(false); }
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var line = input.value.trim();
      input.value = '';
      if (!line) return;
      past.push(line);
      pastAt = past.length;
      print('~ ❯ ' + line, 'shell-cmd');
      var parts = line.split(/\s+/), name = parts[0].toLowerCase();
      if (Object.prototype.hasOwnProperty.call(commands, name)) commands[name](parts.slice(1).join(' '));
      else print(name + ': command not found. Try help.');
    });
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      pastAt = Math.max(0, Math.min(past.length, pastAt + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = past[pastAt] || '';
    });
    // Click anywhere in the window to skip the printing, or to type.
    box.addEventListener('click', function (e) {
      if (!isOn() || !wide.matches || e.target.closest('a') || String(getSelection())) return;
      if (stopPrinting) finish();
      else input.focus({ preventScroll: true });
    });
    return { input: input, print: printAbout, finish: finish };
  }

  document.addEventListener('keydown', function (e) {
    if (!isOn() || !wide.matches || e.ctrlKey || e.metaKey || e.altKey) return;
    if (shell && e.target === shell.input) {
      if (e.key === 'Escape') shell.input.blur();
      return;
    }
    if (e.key === '`' && shell) {
      e.preventDefault();
      shell.finish();
      shell.input.focus();
    }
    else if (/^[1-5]$/.test(e.key)) go(Number(e.key) - 1);
    else if (e.key === 'h') go(here - 1);
    else if (e.key === 'l') go(here + 1);
    else if (e.key === 'j') window.scrollBy(0, 120);
    else if (e.key === 'k') window.scrollBy(0, -120);
  });

  function label() {
    toggle.textContent = isOn() ? '>_ exit' : '>_';
    toggle.setAttribute('aria-label', isOn() ? 'Exit nerd mode' : 'Nerd mode');
    toggle.title = isOn() ? 'Exit nerd mode' : 'Nerd mode';
  }
  function setMode(on) {
    if (on) root.dataset.mode = 'nerd';
    else delete root.dataset.mode;
    try {
      if (on) localStorage.setItem('mode', 'nerd');
      else localStorage.removeItem('mode');
    } catch (e) {}
    label();
    if (shell) {
      if (on) shell.print();
      else shell.finish();
    }
  }
  toggle.addEventListener('click', function () { setMode(!isOn()); });

  function tick() {
    clock.textContent = new Date().toLocaleString('en-US', { weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  }
  tick();
  setInterval(tick, 10000);
  label();
  if (shell && isOn() && wide.matches) shell.print();
})();
