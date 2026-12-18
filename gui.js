(function () {
  "use strict";

  var W = 1110, H = 640;
  var CANVAS_W = 1920, PANEL_X = (CANVAS_W - W) / 2;
  var WIPE_MS = 2000, FEATHER = 46;

  var REDUCED = 0.2;
  var DATA_URL = "assets/gui-data.json?v=3";

  function bezierEase(x1, y1, x2, y2) {
    function b(t, a, c) { var i = 1 - t; return 3 * i * i * t * a + 3 * i * t * t * c + t * t * t; }
    function s(t, a, c) { var i = 1 - t; return 3 * i * i * a + 6 * i * t * (c - a) + 3 * t * t * (1 - c); }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var t = x;
      for (var n = 0; n < 8; n++) {
        var e = b(t, x1, x2) - x;
        if (Math.abs(e) < 1e-5) return b(t, y1, y2);
        var d = s(t, x1, x2);
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      var lo = 0, hi = 1; t = x;
      for (var k = 0; k < 20; k++) { if (b(t, x1, x2) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
      return b(t, y1, y2);
    };
  }
  var WIPE = bezierEase(0.42, 0.05, 0.58, 0.95);

  var THEMES = [
    ["ash", "Ash", "Neutral graphite", 0x090A0C, 0x17191C, 0xD9DBDC, 0x94989C, 0.25],
    ["frost", "Frost", "Cool blue-gray", 0x081015, 0x15242B, 0x9BC7D8, 0x80A6BA, 0.38],
    ["ember", "Ember", "Restrained warmth", 0x100A07, 0x2B1D16, 0xD48A54, 0xAD6F42, 0.40],
    ["amethyst", "Amethyst", "Muted violet", 0x0C0910, 0x211A2C, 0xA48BD0, 0x8570AE, 0.42],
    ["void", "Void", "Deep black-blue", 0x050507, 0x11131A, 0x8D93A5, 0x707686, 0.34],
    ["verdant", "Verdant", "Dark forest green", 0x07100B, 0x15281C, 0x78BD8F, 0x5B976F, 0.39],
    ["crimson", "Crimson", "Dark red cinders", 0x110709, 0x30161C, 0xCF626F, 0xAE4E5B, 0.40],
    ["aurora", "Aurora", "Soft teal light", 0x071013, 0x142C2E, 0x72C8C2, 0x4FA19D, 0.40]
  ];
  function themeByKey(key) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i][0] === key) return THEMES[i];
    return null;
  }

  function channel(a, b, f) { return Math.max(0, Math.min(255, Math.round(a + (b - a) * f))); }
  function mix(from, to, f) {
    return (channel((from >> 16) & 255, (to >> 16) & 255, f) << 16) |
           (channel((from >> 8) & 255, (to >> 8) & 255, f) << 8) |
           channel(from & 255, to & 255, f);
  }
  function hex(rgb) { return "#" + (rgb & 0xFFFFFF).toString(16).padStart(6, "0"); }
  function rgba(rgb, a) {
    var v = Math.max(0, Math.min(255, Math.round(a * 255))) / 255;
    return "rgba(" + ((rgb >> 16) & 255) + "," + ((rgb >> 8) & 255) + "," + (rgb & 255) + "," + v.toFixed(3) + ")";
  }
  function luminance(rgb) {
    return (0.2126 * ((rgb >> 16) & 255) + 0.7152 * ((rgb >> 8) & 255) + 0.0722 * (rgb & 255)) / 255;
  }
  var WHITE = 0xFFFFFF;
  function palette(t) {
    var deep = t[3], mid = t[4], accent = t[5], border = t[6], borderAlpha = t[7];
    var fieldBorder = mix(mid, WHITE, 0.10);
    return {
      "--panel": rgba(deep, 0.91), "--panel-border": rgba(border, borderAlpha),
      "--rail": rgba(deep, 0.95), "--rail-divider": rgba(mix(mid, accent, 0.12), 0.85),
      "--work-top": rgba(mix(mid, WHITE, 0.04), 0.80), "--work-bottom": rgba(deep, 0.90),
      "--row": rgba(mix(deep, mid, 0.62), 0.91), "--row-hover": rgba(mix(deep, mid, 0.80), 0.96),
      "--row-active": rgba(mix(deep, mid, 0.90), 0.98), "--row-border": hex(mix(deep, mid, 1.35)),
      "--row-border-hover": hex(mix(mid, WHITE, 0.14)), "--row-border-active": hex(mix(mid, WHITE, 0.28)),
      "--drawer": rgba(mix(deep, mid, 0.30), 0.985), "--drawer-border": hex(mix(mid, WHITE, 0.08)),
      "--hairline": rgba(mix(mid, WHITE, 0.05), 0.85),
      "--field": hex(mix(deep, mid, 0.72)), "--field-hover": hex(mix(deep, mid, 1.0)),
      "--field-border": hex(fieldBorder), "--field-border-active": hex(mix(mid, WHITE, 0.26)),

      "--field-glow": hex(mix(fieldBorder, accent, 0.45)),
      "--menu": hex(mix(deep, mid, 1.15)), "--menu-border": hex(mix(mid, WHITE, 0.16)),
      "--menu-row-hover": hex(mix(mid, WHITE, 0.08)), "--menu-row-selected": hex(mix(mid, WHITE, 0.20)),
      "--track": hex(mix(deep, mid, 0.95)), "--track-border": hex(mix(mid, WHITE, 0.12)),
      "--knob": hex(mix(mid, WHITE, 0.42)),
      "--accent": hex(accent), "--accent-0": rgba(accent, 0), "--accent-16": rgba(accent, 0.16),
      "--accent-28": rgba(accent, 0.28), "--accent-30": rgba(accent, 0.30), "--accent-75": rgba(accent, 0.75),
      "--on-accent": luminance(accent) > 0.55 ? "#15171A" : "#F3F5F7"
    };
  }
  function paint(node, t) {
    var p = palette(t);
    for (var k in p) node.style.setProperty(k, p[k]);
  }

  var osReduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  function runWipe(host, width, incoming, duration, makeGhost, settle, done) {
    if (osReduced || duration <= 0) { done(); return null; }
    var ghost = makeGhost();
    host.appendChild(ghost);
    if (settle) settle(ghost);
    var edge = document.createElement("div");
    edge.className = "ag-edge";
    paint(edge, incoming);
    host.appendChild(edge);
    var clip = "inset(0 0 0 0)", over = false, start = performance.now();
    function frame(now) {
      var w = typeof width === "function" ? width() : width;
      var t = Math.min(1, (now - start) / duration);
      var x = (CANVAS_W * WIPE(t) - PANEL_X) * w / W;
      var feather = FEATHER * w / W;
      clip = "inset(0 0 0 " + Math.max(0, Math.min(w, x)) + "px)";
      ghost.style.clipPath = clip;
      edge.style.width = feather + "px";
      edge.style.transform = "translateX(" + (x - feather) + "px)";
      edge.style.visibility = x > 0 && x < w + feather ? "visible" : "hidden";
      if (t < 1) { requestAnimationFrame(frame); return; }
      over = true;
      ghost.remove();
      edge.remove();
      done();
    }
    requestAnimationFrame(frame);
    return {
      refresh: function () {
        if (over) return;
        var next = makeGhost();
        next.style.clipPath = clip;
        host.replaceChild(next, ghost);
        ghost = next;
        if (settle) settle(ghost);
      }
    };
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  var SVG_NS = "http://www.w3.org/2000/svg";
  function svg(cls, w, h, parts) {
    var s = document.createElementNS(SVG_NS, "svg");
    s.setAttribute("class", cls);
    s.setAttribute("viewBox", "0 0 " + w + " " + h);
    s.setAttribute("width", w);
    s.setAttribute("height", h);
    s.setAttribute("aria-hidden", "true");
    parts.forEach(function (p) {
      var e = document.createElementNS(SVG_NS, p[0]);
      for (var k in p[1]) e.setAttribute(k, p[1][k]);
      s.appendChild(e);
    });
    return s;
  }
  function same(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every(function (v, i) { return v === b[i]; });
    return a === b;
  }

  function fold(s) {
    return String(s).toLowerCase().replace(/colour/g, "color").replace(/centre/g, "center")
      .replace(/grey/g, "gray").replace(/armour/g, "armor");
  }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  var START_ON = ["Camera", "Chat", "Custom Inventory", "Custom Sky", "Fairy Souls", "Freelook"];

  var SITE_DEFAULTS = { "Module Descriptions": false, "Setting Descriptions": false };

  var EXPLORABLE = { RENDER: true, SETTINGS: true };

  function buildMenu(data, host, fallback) {
    var labels = data.categoryLabels;
    var byName = {}, clickGui = null;
    data.modules.forEach(function (m) {
      byName[m.name] = m;
      if (m.name === "ClickGui" && m.category === "SETTINGS") {
        clickGui = m;
        m.settings.forEach(function (s) { if (s.name in SITE_DEFAULTS) s.value = SITE_DEFAULTS[s.name]; });
      }
      m.on = START_ON.indexOf(m.name) >= 0;
      m.values = m.settings.map(initial);
      m.expanded = m.settings.map(function () { return false; });
      m.scroll = 0;
      m.key = fold(m.name);
      m.labels = m.settings.map(function (s) { return fold(s.name); });
      m.about = fold((m.description || "") + " " + (labels[m.category] || ""));
    });
    function initial(s) { return s.type === "gradient" ? [s.first, s.second] : s.value; }
    var prefAt = {};
    if (clickGui) clickGui.settings.forEach(function (s, i) { prefAt[s.name] = i; });
    function pref(name, otherwise) {
      return clickGui && name in prefAt ? clickGui.values[prefAt[name]] : otherwise;
    }

    var railIndex = {}, skyIndex = -1, skyFirst = null;
    data.rail.forEach(function (r, k) {
      railIndex[r.id] = k;
      if (r.sectioned) { skyIndex = k; skyFirst = r.sections[0]; }
    });

    var state = { rail: "RENDER", section: "RENDER", sky: skyFirst, selected: null, query: "", hits: {}, pageScroll: 0 };
    var theme = themeByKey(current), outgoing = theme;

    var stage = el("div", "ag-stage");
    var scaler = el("div", "ag-scale");
    var root = el("div", "ag");
    scaler.appendChild(root);
    stage.appendChild(scaler);
    paint(root, theme);

    var rail = el("aside", "ag-rail");
    var brand = el("div", "ag-brand");
    var logo = el("img", "ag-logo");
    logo.src = "assets/logo.svg";
    logo.alt = "";
    logo.draggable = false;
    brand.appendChild(logo);
    brand.appendChild(el("span", "ag-word", "FROSTVEIL"));
    rail.appendChild(brand);
    rail.appendChild(el("div", "ag-rule"));
    var cats = el("nav", "ag-cats");

    var glider = el("div", "ag-glider");
    cats.appendChild(glider);
    rail.appendChild(cats);
    var foot = el("div", "ag-foot");
    foot.appendChild(el("div", "ag-rule"));
    var settingsEntry = el("button", "ag-cat ag-settings");
    settingsEntry.type = "button";
    settingsEntry.appendChild(el("span", null, "Settings"));
    settingsEntry.addEventListener("click", function () { go("SETTINGS", "SETTINGS"); });
    foot.appendChild(settingsEntry);
    rail.appendChild(foot);
    root.appendChild(rail);

    var entries = {};
    var subs = el("div", "ag-subs");
    var subList = el("div", "ag-sublist");
    subs.appendChild(subList);
    data.rail.forEach(function (r) {
      var b = el("button", "ag-cat");
      b.type = "button";
      b.appendChild(el("span", null, r.label));
      if (r.sectioned) b.appendChild(el("i", "ag-chev"));
      if (!EXPLORABLE[r.id]) {
        b.disabled = true;
        b.classList.add("locked");
      }

      b.addEventListener("click", function () { go(r.id, r.sectioned ? state.sky : r.sections[0]); });
      cats.appendChild(b);
      entries[r.id] = b;
      if (!r.sectioned) return;
      r.sections.forEach(function (sec) {
        var s = el("button", "ag-sub");
        s.type = "button";
        s.setAttribute("data-section", sec);
        s.appendChild(el("span", null, labels[sec]));
        s.addEventListener("click", function () { go(r.id, sec); });
        subList.appendChild(s);
      });
      cats.appendChild(subs);
    });

    var work = el("section", "ag-work");
    var head = el("header", "ag-head");
    var heading = el("div", "ag-heading");
    var kicker = el("div", "ag-kicker");
    var title = el("div", "ag-title");
    heading.appendChild(kicker);
    heading.appendChild(title);
    head.appendChild(heading);

    var search = el("div", "ag-search");
    search.appendChild(svg("ag-glass", 27, 32, [["circle", { cx: 13, cy: 15.12, r: 4.18 }],
      ["line", { x1: 15.97, y1: 18.2, x2: 18.72, y2: 20.95 }]]));
    var input = el("input");
    input.type = "text";
    input.placeholder = "Search modules";
    input.spellcheck = false;
    input.autocomplete = "off";
    input.maxLength = 48;
    input.setAttribute("aria-label", "Search modules");
    search.appendChild(input);
    var clear = el("button", "ag-clear");
    clear.type = "button";
    clear.setAttribute("aria-label", "Clear search");
    clear.appendChild(svg("", 22, 32, [["line", { x1: 4.5, y1: 11.5, x2: 13.5, y2: 20.5 }],
      ["line", { x1: 13.5, y1: 11.5, x2: 4.5, y2: 20.5 }]]));
    search.appendChild(clear);
    head.appendChild(search);
    work.appendChild(head);
    var body = el("div", "ag-body");
    var scroll = el("div", "ag-scroll");
    var content = el("div", "ag-content");
    scroll.appendChild(content);
    body.appendChild(scroll);
    var thumb = el("div", "ag-thumb");
    body.appendChild(thumb);
    work.appendChild(body);

    var drawer = el("aside", "ag-drawer");
    drawer.inert = true;
    var dhead = el("div", "ag-dhead");
    var dkicker = el("div", "ag-kicker", "Feature Settings");
    var dtitle = el("div", "ag-dtitle");
    var dbtns = el("div", "ag-dbtns");
    var resetBtn = el("button", "ag-btn", "Reset");
    resetBtn.type = "button";
    var closeBtn = el("button", "ag-btn armed", "Close");
    closeBtn.type = "button";
    dbtns.appendChild(resetBtn);
    dbtns.appendChild(closeBtn);
    dhead.appendChild(dkicker);
    dhead.appendChild(dtitle);
    dhead.appendChild(dbtns);
    drawer.appendChild(dhead);
    var ddesc = el("div", "ag-ddesc");
    drawer.appendChild(ddesc);
    var dbody = el("div", "ag-dbody");
    var dscroll = el("div", "ag-dscroll");
    var drows = el("div", "ag-drows");
    dscroll.appendChild(drows);
    dbody.appendChild(dscroll);
    var dthumb = el("div", "ag-thumb");
    dbody.appendChild(dthumb);
    drawer.appendChild(dbody);
    work.appendChild(drawer);
    root.appendChild(work);
    var tip = el("div", "ag-tip");
    root.appendChild(tip);

    var menu = null, menuField = null, menuAbove = false, menuHi = -1;
    var listening = null;
    var tipTimer = 0, tipOwner = null, tipEvent = null;
    function resetTransient() {
      closeMenu();
      stopListening();
      hideTip();
    }

    function go(railId, section) {
      if (railId === state.rail && section === state.section && !state.query) return;
      state.rail = railId;
      state.section = section;
      if (railId === "SKYBLOCK") state.sky = section;
      var a = document.activeElement;
      if (a && root.contains(a) && a.blur) a.blur();
      closeDrawer();
      state.query = "";
      input.value = "";
      search.classList.remove("has-text");
      renderRail();
      renderPage(true);
      scroll.scrollTop = 0;
    }

    function renderRail() {
      var open = state.rail === "SKYBLOCK";
      subs.classList.toggle("open", open);
      Object.keys(entries).forEach(function (id) { entries[id].classList.toggle("on", id === state.rail); });
      settingsEntry.classList.toggle("lit", state.rail === "SETTINGS");
      each(subList.children, function (s) {
        s.classList.toggle("on", open && s.getAttribute("data-section") === state.section);
      });

      var k = railIndex[state.rail];
      glider.classList.toggle("out", k === undefined);
      if (k !== undefined) glider.style.transform = "translateY(" + (k * 40 + (open && k > skyIndex ? 130 : 0)) + "px)";
      requestAnimationFrame(updateFades);
    }

    function updateFades() {
      var below = cats.scrollHeight - cats.clientHeight - cats.scrollTop;
      cats.classList.toggle("fade-top", cats.scrollTop > 0.5);
      cats.classList.toggle("fade-bottom", below > 0.5);
    }
    cats.addEventListener("scroll", updateFades, { passive: true });
    subs.addEventListener("transitionend", updateFades);

    function renderPage(animate) {
      resetTransient();
      var list, kick, name, empty;
      if (state.query) {
        list = results(state.query);
        kick = "Search";
        name = list.length === 0 ? "No results" : list.length === 1 ? "1 result" : list.length + " results";
        empty = "Nothing matches “" + state.query + "”.";
      } else if (state.rail === "SETTINGS") {
        list = data.modules.filter(function (m) { return m.category === "SETTINGS"; });
        kick = "Frostveil";
        name = "Settings";
      } else {
        list = data.modules.filter(function (m) { return m.category === state.section; });
        kick = state.rail === "SKYBLOCK" ? "SkyBlock" : "Category";
        name = labels[state.section];
        empty = "Nothing in this section yet.";
      }
      kicker.textContent = kick;
      title.textContent = name;
      content.textContent = "";
      if (state.rail === "SETTINGS" && !state.query) content.appendChild(themeGrid());
      var grid = el("div", "ag-grid");
      list.forEach(function (m, i) { grid.appendChild(card(m, i)); });
      content.appendChild(grid);
      if (!list.length && empty) content.appendChild(el("div", "ag-empty", empty));
      if (animate && !osReduced) { replay(heading); replay(content); }
      requestAnimationFrame(updateThumb);
    }

    function replay(node) {
      node.classList.remove("enter");
      void node.offsetWidth;
      node.classList.add("enter");
    }

    function results(query) {
      var q = fold(query), found = [];
      state.hits = {};
      data.modules.forEach(function (m) {
        if (!EXPLORABLE[m.category]) return;
        var at = m.key.indexOf(q);
        var rank = m.key === q ? 0 : at === 0 ? 1 : at > 0 ? 2 : 9, row = -1;
        if (rank === 9) {
          m.labels.forEach(function (l, i) {
            var la = l.indexOf(q);
            var r = l === q ? 3 : la === 0 ? 4 : la > 0 ? 5 : 9;
            if (r < rank && shown(m, i, true)) { rank = r; row = i; }
          });
        }
        if (rank === 9 && m.about.indexOf(q) >= 0) rank = 6;
        if (rank === 9) return;
        if (row >= 0) state.hits[m.name] = row;
        found.push({ m: m, rank: rank });
      });
      found.sort(function (a, b) { return a.rank - b.rank || (a.m.key < b.m.key ? -1 : a.m.key > b.m.key ? 1 : 0); });
      return found.map(function (f) { return f.m; });
    }

    function themeGrid() {
      var grid = el("div", "ag-themes");
      THEMES.forEach(function (t, i) {
        var c = el("button", "ag-theme" + (t[0] === theme[0] ? " on" : ""));
        c.type = "button";
        c.setAttribute("data-key", t[0]);
        c.style.setProperty("--i", Math.min(i, 6));
        var sw = el("span", "ag-swatch");
        [t[3], t[4], t[5]].forEach(function (rgb) { var s = el("i"); s.style.background = hex(rgb); sw.appendChild(s); });
        c.appendChild(sw);
        c.appendChild(el("span", "ag-theme-name", t[1]));
        c.appendChild(el("span", "ag-theme-note", t[2]));
        c.addEventListener("click", function () { setTheme(t[0]); });
        grid.appendChild(c);
      });
      return grid;
    }

    function switchEl(on, label) {
      var sw = el("button", "ag-switch" + (on ? " on" : ""));
      sw.type = "button";
      sw.setAttribute("aria-label", label);
      sw.setAttribute("aria-pressed", on ? "true" : "false");
      sw.appendChild(el("i"));
      return sw;
    }
    function setSwitch(sw, on) {
      sw.classList.toggle("on", on);
      sw.setAttribute("aria-pressed", on ? "true" : "false");
    }

    function card(m, i) {
      var c = el("div", "ag-card" + (m.on ? " on" : "") + (state.selected === m.name ? " active" : ""));
      c.setAttribute("data-module", m.name);
      c.style.setProperty("--i", Math.min(i, 6));
      c.appendChild(el("span", "ag-name", m.name));
      var sw = switchEl(m.on, m.name);
      sw.addEventListener("click", function (e) {
        e.stopPropagation();
        m.on = !m.on;
        c.classList.toggle("on", m.on);
        setSwitch(sw, m.on);
      });
      c.appendChild(sw);

      c.addEventListener("click", function () { openDrawer(m); });
      c.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        if (state.selected === m.name) closeDrawer(); else openDrawer(m);
      });
      hoverTip(c, m.description, "Module Descriptions");
      return c;
    }

    function openDrawer(m) {
      if (state.selected === m.name) return;
      var row = state.query ? state.hits[m.name] : undefined;
      if (drawn && state.selected) drawn.scroll = dscroll.scrollTop;
      state.selected = m.name;
      root.classList.add("drawer-open");
      drawer.inert = false;
      markActive();
      if (row !== undefined) reveal(m, row);
      renderDrawer();

      if (row !== undefined && rowEls[row]) dscroll.scrollTop = rowEls[row].offsetTop - dscroll.clientHeight / 3;
      updateDrawerThumb();
    }
    function closeDrawer() {
      if (!state.selected) return;
      if (drawn) drawn.scroll = dscroll.scrollTop;
      state.selected = null;
      root.classList.remove("drawer-open");
      drawer.inert = true;
      resetTransient();
      markActive();
    }
    function markActive() {
      each(content.querySelectorAll(".ag-card"), function (c) {
        c.classList.toggle("active", c.getAttribute("data-module") === state.selected);
      });
    }
    function reveal(m, i) {
      var p = m.settings[i].revealedBy;
      while (p !== undefined) {
        if (m.settings[p].type === "header") m.values[p] = true; else m.expanded[p] = true;
        p = m.settings[p].revealedBy;
      }
    }

    var drawn = null, rowEls = [];
    resetBtn.addEventListener("click", function () {
      var m = drawn;
      if (!m || !resetBtn.classList.contains("armed")) return;
      m.values = m.settings.map(initial);
      m.expanded = m.settings.map(function () { return false; });
      if (m === clickGui) applyPrefs();
      renderDrawer();
    });
    closeBtn.addEventListener("click", closeDrawer);
    dscroll.addEventListener("scroll", function () {
      if (drawn && state.selected) drawn.scroll = dscroll.scrollTop;
      hideTip();
      updateDrawerThumb();
      if (menu) requestAnimationFrame(function () { anchorMenu(false); });
    }, { passive: true });

    function renderDrawer() {
      var m = state.selected && byName[state.selected];
      if (!m) return;
      var keep = drawn === m ? dscroll.scrollTop : m.scroll;
      drawn = m;
      resetTransient();
      rowEls = [];
      dtitle.textContent = m.name;
      dtitle.title = m.name;
      ddesc.textContent = m.description || "";
      drows.textContent = "";
      m.settings.forEach(function (s, i) { if (shown(m, i, false)) drows.appendChild(row(m, s, i)); });
      if (!drows.children.length) drows.appendChild(el("div", "ag-empty", "Nothing to set here."));
      armReset(m);
      dscroll.scrollTop = keep;
      updateDrawerThumb();
    }

    function shown(m, i, ignoreFolds) {
      var s = m.settings[i];
      if (s.when) {
        for (var k = 0; k < s.when.length; k++) {
          if (s.when[k].values.indexOf(m.values[s.when[k].driver]) < 0) return false;
        }
      } else if (!s.visible) return false;
      if (s.revealedBy === undefined) return true;
      if (!shown(m, s.revealedBy, ignoreFolds)) return false;
      if (ignoreFolds) return true;
      return m.settings[s.revealedBy].type === "header" ? m.values[s.revealedBy] === true : m.expanded[s.revealedBy];
    }
    function hasChildren(m, i) {
      for (var k = 0; k < m.settings.length; k++) if (m.settings[k].revealedBy === i) return true;
      return false;
    }
    function drives(m, i) {
      for (var k = 0; k < m.settings.length; k++) {
        var w = m.settings[k].when;
        if (w) for (var j = 0; j < w.length; j++) if (w[j].driver === i) return true;
      }
      return false;
    }
    function resettable(s) { return s.type !== "header" && s.type !== "action"; }
    function isChanged(m, i) { return resettable(m.settings[i]) && !same(m.values[i], initial(m.settings[i])); }

    function armReset(m) {
      var any = false;
      for (var i = 0; i < m.settings.length && !any; i++) any = isChanged(m, i);
      resetBtn.classList.toggle("armed", any);
    }
    function markChanged(m, i) {
      var r = rowEls[i];
      if (r) r.classList.toggle("changed", pref("Changed Dots", true) === true && isChanged(m, i));
      armReset(m);
    }

    function write(m, i, v, redraw) {
      m.values[i] = v;
      if (m === clickGui) applyPrefs();
      if (redraw || drives(m, i) || (m === clickGui && m.settings[i].name === "Changed Dots")) renderDrawer();
      else markChanged(m, i);
    }

    function row(m, s, i) {
      var r = el("div", "ag-row ag-" + s.type);
      rowEls[i] = r;
      if (s.revealedBy !== undefined && m.settings[s.revealedBy].type !== "header") r.classList.add("child");
      hoverTip(r, s.description, "Setting Descriptions");
      var kids = hasChildren(m, i);
      if (s.type === "header") {
        var open = m.values[i] === true;
        r.appendChild(el("span", "ag-caption", s.name));
        if (kids) {
          r.classList.add("folds");
          r.classList.toggle("open", open);
          r.appendChild(el("i", "ag-chev " + (open ? "up" : "down")));
          r.addEventListener("click", function () { write(m, i, !m.values[i], true); });
        }
        return r;
      }
      if (pref("Changed Dots", true) === true && isChanged(m, i)) r.classList.add("changed");
      var line = el("div", "ag-line");
      line.appendChild(el("span", "ag-label", s.name));
      r.appendChild(line);
      if (kids) {

        var disclose = el("button", "ag-disclose");
        disclose.type = "button";
        disclose.setAttribute("aria-label", m.expanded[i] ? "Show less" : "Show more");
        disclose.appendChild(el("i", "ag-chev " + (m.expanded[i] ? "up" : "down")));
        disclose.addEventListener("click", function (e) {
          e.stopPropagation();
          m.expanded[i] = !m.expanded[i];
          renderDrawer();
        });
        disclose.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
        line.appendChild(disclose);
      }
      var value = m.values[i];
      switch (s.type) {
        case "boolean": {

          var sw = switchEl(value, s.name);
          line.appendChild(sw);
          r.addEventListener("click", function () {
            var v = !m.values[i];
            setSwitch(sw, v);
            write(m, i, v, false);
          });
          break;
        }
        case "number": numberRow(m, s, i, r, line); break;
        case "mode": modeRow(m, s, i, r); break;
        case "string":
        case "path": {
          var box = el("input", "ag-field ag-text");
          box.type = "text";
          box.value = value == null ? "" : value;
          box.placeholder = "—";
          box.spellcheck = false;
          box.autocomplete = "off";
          box.maxLength = 120;
          box.addEventListener("input", function () { m.values[i] = box.value; markChanged(m, i); });
          box.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); box.blur(); }
          });
          r.appendChild(box);
          break;
        }
        case "keybind": line.appendChild(keyChip(m, i, value)); break;
        case "rgb":
          line.appendChild(colourInput(value, function (argb) { m.values[i] = argb; markChanged(m, i); }));
          break;
        case "gradient": {
          var pair = el("span", "ag-pair");
          pair.appendChild(colourInput(value[0], function (argb) { m.values[i] = [argb, m.values[i][1]]; markChanged(m, i); }));
          pair.appendChild(colourInput(value[1], function (argb) { m.values[i] = [m.values[i][0], argb]; markChanged(m, i); }));
          line.appendChild(pair);
          break;
        }
        case "action": {
          var act = el("button", "ag-btn armed", s.button || "Run");
          act.type = "button";
          act.addEventListener("click", function () {
            act.classList.remove("pressed");
            void act.offsetWidth;
            act.classList.add("pressed");
          });
          line.appendChild(act);
          break;
        }
        default:

          line.appendChild(el("span", "ag-value", value == null ? "" : String(value)));
      }
      return r;
    }

    function numberRow(m, s, i, r, line) {
      var readout = el("span", "ag-value", number(s, m.values[i]));
      line.appendChild(readout);
      var track = el("div", "ag-slider");
      var fill = el("i", "ag-fill");
      var knob = el("b", "ag-knob");
      track.appendChild(fill);
      track.appendChild(knob);
      r.appendChild(track);
      function place(v) {
        var f = s.max === s.min ? 0 : Math.max(0, Math.min(1, (v - s.min) / (s.max - s.min)));
        knob.style.left = fill.style.width = "calc(5.25px + (100% - 10.5px) * " + f + ")";
      }
      function at(e) {
        var rect = track.getBoundingClientRect(), k = rect.width / track.offsetWidth;
        var f = (e.clientX - rect.left - 5.25 * k) / Math.max(1, rect.width - 10.5 * k);
        var v = s.min + Math.max(0, Math.min(1, f)) * (s.max - s.min);
        if (s.step > 0) v = s.min + Math.round((v - s.min) / s.step) * s.step;
        return Math.max(s.min, Math.min(s.max, +v.toFixed(6)));
      }
      place(m.values[i]);

      var dragging = false;
      function move(e) {
        if (!dragging) return;
        var v = at(e);
        if (v === m.values[i]) return;
        m.values[i] = v;
        place(v);
        readout.textContent = number(s, v);
        markChanged(m, i);
      }
      function end() {
        if (!dragging) return;
        dragging = false;
        r.classList.remove("dragging");
        write(m, i, m.values[i], false);
      }
      r.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        e.preventDefault();
        dragging = true;
        r.classList.add("dragging");
        hideTip();
        try { r.setPointerCapture(e.pointerId); } catch (_) {  }
        move(e);
      });
      r.addEventListener("pointermove", move);
      r.addEventListener("pointerup", end);
      r.addEventListener("pointercancel", end);
      r.addEventListener("lostpointercapture", end);
    }

    function modeRow(m, s, i, r) {

      var themeRow = m === clickGui && s.name === "Theme";
      var now = function () { return themeRow ? theme[1] : m.values[i]; };
      var pick = function (v) { if (themeRow) setTheme(v.toLowerCase()); else write(m, i, v, true); };
      var field = el("button", "ag-field ag-select");
      field.type = "button";
      var text = el("span", null, now());
      if (themeRow) text.setAttribute("data-theme-field", "");
      field.appendChild(text);
      field.appendChild(el("i", "ag-chev down"));
      field.addEventListener("click", function () {
        if (menuField === field) { closeMenu(); return; }
        openMenu(field, s.options, now(), pick);
      });

      field.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        closeMenu();
        var o = s.options, k = o.indexOf(now());
        pick(o[(k - 1 + o.length) % o.length]);
      });
      r.appendChild(field);
    }

    function keyChip(m, i, value) {
      var chip = el("button", "ag-chip" + (value && value !== "NONE" ? "" : " unbound"), value || "NONE");
      chip.type = "button";
      chip.addEventListener("click", function () {
        if (listening && listening.chip === chip) { stopListening(); return; }
        listen(chip, m, i);
      });

      chip.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        if (listening && listening.chip === chip) { stopListening(); return; }
        stopListening();
        chip.textContent = "NONE";
        chip.classList.add("unbound");
        write(m, i, "NONE", false);
      });
      return chip;
    }
    function listen(chip, m, i) {
      stopListening();
      hideTip();
      listening = { chip: chip, m: m, i: i, before: chip.textContent };
      chip.textContent = "PRESS A KEY";
      chip.classList.add("listening");
    }
    function stopListening() {
      if (!listening) return;
      listening.chip.textContent = listening.before;
      listening.chip.classList.remove("listening");
      listening = null;
    }
    function bind(name) {
      var l = listening;
      listening = null;
      l.chip.classList.remove("listening");
      l.chip.classList.toggle("unbound", name === "NONE");
      l.chip.textContent = name;
      write(l.m, l.i, name, false);
    }

    function number(s, v) {
      var decimals = !s.step || s.step >= 1 ? 0 : (String(s.step).split(".")[1] || "").length;
      return v.toFixed(decimals) + (s.unit || "");
    }
    function argbCss(argb) {
      var a = ((argb >>> 24) & 255) / 255;
      return "rgba(" + ((argb >> 16) & 255) + "," + ((argb >> 8) & 255) + "," + (argb & 255) + "," + a.toFixed(3) + ")";
    }
    function colourInput(argb, onChange) {
      var wrap = el("label", "ag-colour");
      wrap.style.setProperty("--c", argbCss(argb));
      var pick = el("input");
      pick.type = "color";
      pick.value = hex(argb);
      pick.addEventListener("input", function () {
        var next = (((argb >>> 24) << 24) | parseInt(pick.value.slice(1), 16)) | 0;
        wrap.style.setProperty("--c", argbCss(next));
        onChange(next);
      });
      wrap.appendChild(pick);
      return wrap;
    }
    function keyName(e) {
      var k = e.key;
      if (k === " ") return "SPACE";
      if (k.length === 1) return k.toUpperCase();
      var side = e.location === 2 ? "R" : "L";
      var names = { Shift: side + "SHIFT", Control: side + "CONTROL", Alt: side + "ALT", Meta: "SUPER",
        ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT", CapsLock: "CAPS LOCK",
        PageUp: "PAGE UP", PageDown: "PAGE DOWN" };
      return names[k] || k.toUpperCase().slice(0, 12);
    }

    function openMenu(field, options, currentValue, choose) {
      resetTransient();
      menu = el("div", "ag-menu");
      menuField = field;
      field.classList.add("open");
      options.forEach(function (o, k) {
        var item = el("button", "ag-option" + (o === currentValue ? " on" : ""));
        item.type = "button";
        item.tabIndex = -1;
        item.style.setProperty("--k", Math.min(k, 8));
        item.appendChild(el("span", null, o));
        item.addEventListener("click", function () { closeMenu(); choose(o); });
        item.addEventListener("pointermove", function () { if (menuHi !== k) highlight(k, false); });
        menu.appendChild(item);
      });
      menu.style.minWidth = field.offsetWidth + "px";
      root.appendChild(menu);
      anchorMenu(true);
      var at = options.indexOf(currentValue);
      highlight(at, false);

      if (at >= 0) menu.scrollTop = menu.children[at].offsetTop - 5 - 3 * 34;
    }
    function anchorMenu(first) {
      if (!menu) return;
      if (!menuField.isConnected) { closeMenu(); return; }
      var f = menuField.getBoundingClientRect(), v = dscroll.getBoundingClientRect(), rr = root.getBoundingClientRect();
      if (f.bottom <= v.top || f.top >= v.bottom) { closeMenu(); return; }
      var k = rr.width / W;
      var left = (f.left - rr.left) / k, top = (f.top - rr.top) / k, bottom = (f.bottom - rr.top) / k;
      if (first) {

        var h = menu.offsetHeight, below = H - 8 - (bottom + 5), above = top - 5 - 8;
        menuAbove = h > below && (h <= above || above > below);
        var room = menuAbove ? above : below;
        if (h > room) menu.style.maxHeight = Math.max(80, room) + "px";
        menu.classList.toggle("above", menuAbove);
      }
      var w = menu.offsetWidth;
      menu.style.left = Math.max(8, Math.min(left, W - w - 8)) + "px";
      menu.style.top = (menuAbove ? top - 5 - menu.offsetHeight : bottom + 5) + "px";
    }
    function closeMenu() {
      if (!menu) return;
      menu.remove();
      menuField.classList.remove("open");
      menu = null;
      menuField = null;
      menuHi = -1;
    }
    function highlight(k, reveal) {
      if (!menu) return;
      var items = menu.children;
      if (items[menuHi]) items[menuHi].classList.remove("hi");
      menuHi = k;
      var it = items[k];
      if (!it) return;
      it.classList.add("hi");
      if (!reveal) return;
      if (it.offsetTop < menu.scrollTop + 5) menu.scrollTop = it.offsetTop - 5;
      else if (it.offsetTop + it.offsetHeight > menu.scrollTop + menu.clientHeight - 5) menu.scrollTop = it.offsetTop + it.offsetHeight - menu.clientHeight + 5;
    }

    function menuKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return;
      var n = menu.children.length;
      if (e.key === "Tab") { closeMenu(); return; }
      if (e.key === "ArrowDown") highlight(menuHi < 0 ? 0 : (menuHi + 1) % n, true);
      else if (e.key === "ArrowUp") highlight(menuHi < 0 ? n - 1 : (menuHi - 1 + n) % n, true);
      else if (e.key === "Enter" || e.key === " ") { if (menu.children[menuHi]) menu.children[menuHi].click(); }
      else if (e.key === "Escape") closeMenu();
      e.preventDefault();
      e.stopPropagation();
    }

    function hoverTip(target, text, prefName) {
      if (!text) return;
      target.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "touch") return;
        tipEvent = e;
        clearTimeout(tipTimer);
        tipTimer = setTimeout(function () {
          if (pref(prefName, false) !== true || menu || listening || !target.isConnected) return;
          tipOwner = target;
          tip.textContent = text;
          tip.style.transition = "none";
          tip.classList.remove("on");
          placeTip();
          void tip.offsetWidth;
          tip.style.transition = "";
          tip.classList.add("on");
        }, 70);
      });
      target.addEventListener("pointermove", function (e) {
        tipEvent = e;
        if (tipOwner === target) placeTip();
      });
      target.addEventListener("pointerleave", function () {
        if (!tipOwner || tipOwner === target) hideTip();
      });
    }
    function hideTip() {
      clearTimeout(tipTimer);
      tipOwner = null;
      tip.classList.remove("on");
    }
    function placeTip() {
      var e = tipEvent;
      if (!e) return;
      var rr = root.getBoundingClientRect(), k = rr.width / W;
      var px = (e.clientX - rr.left) / k, py = (e.clientY - rr.top) / k;
      var w = tip.offsetWidth, h = tip.offsetHeight;
      var x = px + 15, y = py + 19, flipX = false, flipY = false;
      if (x + w > W) { x = px - 15 - w; flipX = true; }
      if (y + h > H) { y = py - 12 - h; flipY = true; }
      tip.style.left = Math.max(8, Math.min(W - w - 8, x)) + "px";
      tip.style.top = Math.max(8, Math.min(H - h - 8, y)) + "px";
      tip.style.transformOrigin = (flipX ? "right " : "left ") + (flipY ? "bottom" : "top");
    }

    input.addEventListener("input", function () {
      search.classList.toggle("has-text", input.value.length > 0);
      var q = input.value.trim(), was = state.query;
      if (q === was) return;
      if (!was) state.pageScroll = scroll.scrollTop;
      state.query = q;
      if (!was || !q) closeDrawer();
      renderPage(!was || !q);
      scroll.scrollTop = q ? 0 : state.pageScroll;
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        e.preventDefault();
        clearSearch();
        input.blur();
      } else if (e.key === "Enter") {
        e.preventDefault();
        var top = content.querySelector(".ag-card");
        if (state.query && top) openDrawer(byName[top.getAttribute("data-module")]);
        input.blur();
      }
    });
    function clearSearch() {
      if (!input.value) return;
      input.value = "";
      input.dispatchEvent(new Event("input"));
    }
    clear.addEventListener("click", function () { clearSearch(); input.focus({ preventScroll: true }); });
    search.addEventListener("pointerdown", function (e) {
      if (e.target === input || clear.contains(e.target)) return;
      e.preventDefault();
      input.focus({ preventScroll: true });
    });

    var hovering = false;
    root.addEventListener("pointerenter", function () { hovering = true; });
    root.addEventListener("pointerleave", function () { hovering = false; hideTip(); });
    document.addEventListener("keydown", function (e) {
      if (listening) {
        if ((e.ctrlKey || e.metaKey) && e.key !== "Control" && e.key !== "Meta") return;
        e.preventDefault();
        e.stopPropagation();

        bind(e.key === "Escape" ? "NONE" : keyName(e));
        return;
      }
      if (menu) { menuKey(e); return; }
      var a = document.activeElement;
      var typing = !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable);
      if (e.key === "Escape") {

        if (typing || !(hovering || root.contains(a))) return;
        if (state.query) clearSearch();
        else if (state.selected) closeDrawer();
        else return;
        e.preventDefault();
        return;
      }

      if (typing || !hovering || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1 && /\S/.test(e.key)) input.focus({ preventScroll: true });
    }, true);

    document.addEventListener("pointerdown", function (e) {
      if (listening && e.target !== listening.chip) stopListening();
      if (menu && !menu.contains(e.target) && !menuField.contains(e.target)) closeMenu();
    }, true);
    document.addEventListener("focusin", function (e) {
      if (listening && e.target !== listening.chip) stopListening();
    });

    function thumbFor(view, bar) {
      var vh = view.clientHeight, full = view.scrollHeight;
      if (full <= vh + 1) { bar.style.opacity = "0"; return; }
      var h = Math.max(vh * 0.08, vh * vh / full);
      bar.style.opacity = "1";
      bar.style.height = h + "px";
      bar.style.transform = "translateY(" + (view.scrollTop / (full - vh) * (vh - h)) + "px)";
    }
    function updateThumb() { thumbFor(scroll, thumb); }
    function updateDrawerThumb() { thumbFor(dscroll, dthumb); }
    scroll.addEventListener("scroll", function () { updateThumb(); hideTip(); }, { passive: true });

    function motion() { return pref("Reduced Motion", false) === true ? REDUCED : 1; }
    function applyPrefs() {
      root.classList.toggle("no-indicator", pref("Indicator Line", true) === false);
      root.style.setProperty("--m", String(motion()));
      if (pref("Module Descriptions", false) !== true && pref("Setting Descriptions", false) !== true) hideTip();
    }

    function fit() { scaler.style.transform = "scale(" + stage.clientWidth / W + ")"; }
    new ResizeObserver(fit).observe(stage);

    var wipe = null, refreshQueued = false;
    function snapshot() {
      var g = root.cloneNode(true);
      g.classList.add("ag-ghost");
      g.setAttribute("aria-hidden", "true");
      g.inert = true;
      paint(g, outgoing);

      each(g.querySelectorAll(".ag-theme"), function (c) { c.classList.toggle("on", c.getAttribute("data-key") === outgoing[0]); });
      each(g.querySelectorAll("[data-theme-field]"), function (s) { s.textContent = outgoing[1]; });
      return g;
    }

    function settle(g) {
      var pick = ".ag-cats, .ag-scroll, .ag-dscroll, .ag-menu";
      var from = root.querySelectorAll(pick), to = g.querySelectorAll(pick);
      for (var k = 0; k < from.length && k < to.length; k++) to[k].scrollTop = from[k].scrollTop;
    }
    function queueRefresh() {
      if (!wipe || refreshQueued) return;
      refreshQueued = true;
      requestAnimationFrame(function () {
        refreshQueued = false;
        if (wipe) wipe.refresh();
      });
    }
    new MutationObserver(queueRefresh).observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    root.addEventListener("scroll", queueRefresh, true);
    root.addEventListener("input", queueRefresh, true);

    function applyTheme(t, done) {
      resetTransient();
      outgoing = theme;
      theme = t;

      root.classList.add("instant");
      paint(root, t);
      each(root.querySelectorAll(".ag-theme"), function (c) { c.classList.toggle("on", c.getAttribute("data-key") === t[0]); });
      each(root.querySelectorAll("[data-theme-field]"), function (s) { s.textContent = t[1]; });
      void root.offsetWidth;
      requestAnimationFrame(function () { root.classList.remove("instant"); });
      wipe = runWipe(scaler, W, t, WIPE_MS * motion(), snapshot, settle, function () {
        wipe = null;
        done();
      });
    }

    applyPrefs();
    renderRail();
    renderPage(false);
    host.insertBefore(stage, fallback);
    fallback.style.display = "none";
    fit();
    requestAnimationFrame(function () { updateThumb(); updateFades(); });
    return { setTheme: applyTheme };
  }

  function startMenu() {
    var frame = document.querySelector(".shot .frame");
    if (!frame || !window.ResizeObserver || !window.MutationObserver || !window.fetch) return;
    if (!window.matchMedia("(min-width: 900px)").matches) return;
    fetch(DATA_URL).then(function (r) {
      if (!r.ok) throw new Error("gui data " + r.status);
      return r.json();
    }).then(function (data) {
      gui = buildMenu(data, frame.parentNode, frame);
    }).catch(function (e) {

      if (window.console) console.warn("frostveil menu:", e);
    });
  }

  var current = "frost";
  var gui = null;
  var dots = [];
  var label = null;
  var wiping = false;

  function setTheme(key) {
    var incoming = themeByKey(key);
    if (!incoming || wiping || key === current) return;
    wiping = true;
    current = key;
    dots.forEach(function (d) { d.setAttribute("aria-pressed", d.getAttribute("data-key") === key ? "true" : "false"); });
    if (label) label.textContent = incoming[1];
    var finish = function () { wiping = false; };
    if (gui) gui.setTheme(incoming, finish);
    else swapShot(incoming, finish);
  }

  function swapShot(incoming, done) {
    var img = document.getElementById("shot");
    if (!img) { done(); return; }
    var frame = img.parentNode;
    var next = new Image();
    next.onload = next.onerror = function () {
      var old = img.cloneNode(true);
      old.removeAttribute("id");
      old.className = "ag-ghost";
      old.alt = "";
      old.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      img.src = next.src;
      img.alt = "The Frostveil ClickGUI in the " + incoming[1] + " theme";
      runWipe(frame, function () { return frame.clientWidth; }, incoming, WIPE_MS, function () { return old; }, null, done);
    };
    next.src = "assets/shots/gui-" + incoming[0] + ".jpg";
  }

  function buildDots() {
    label = document.getElementById("theme-name");
    if (!label) return;
    var row = label.parentNode;
    THEMES.forEach(function (t) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot";
      dot.title = t[1];
      dot.setAttribute("data-key", t[0]);
      dot.style.setProperty("--c", hex(t[5]));
      dot.setAttribute("aria-label", t[1] + " theme");
      dot.setAttribute("aria-pressed", t[0] === current ? "true" : "false");
      dot.addEventListener("mouseenter", function () { if (!gui) new Image().src = "assets/shots/gui-" + t[0] + ".jpg"; }, { once: true });
      dot.addEventListener("click", function () { setTheme(t[0]); });
      row.insertBefore(dot, label);
      dots.push(dot);
    });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
  buildDots();
  startMenu();
})();
