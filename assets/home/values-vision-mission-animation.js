/*
 * Values → Vision → Mission — isometric process animation
 * Van Shea Creative · home-2027
 *
 * Plain JS, no dependencies. Builds an isometric SVG scene inside
 * [data-vvm-stage], then steps through four states by adding
 * .is-s1 … .is-s4 classes to the root. All motion lives in the CSS.
 *
 * Markup expected:
 *   <section class="vvm" data-vvm>
 *     <div class="vvm-stage" data-vvm-stage></div>
 *     <ol class="vvm-steps"> <li data-vvm-step>…</li> ×4 </ol>
 *     <div class="vvm-controls"> <button data-vvm-goto="1">… <button data-vvm-pause> </div>
 *   </section>
 */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var U = 22;                       // one iso unit in px
  var C30 = Math.cos(Math.PI / 6);
  var STEP_MS = [6500, 6500, 7500, 9000];

  // iso projection: x runs down-right, y runs down-left, z runs up
  function P(x, y, z) {
    return [(x - y) * C30 * U, (x + y) * 0.5 * U - z * U];
  }

  var bounds;
  function grow(p) {
    bounds.minX = Math.min(bounds.minX, p[0]); bounds.maxX = Math.max(bounds.maxX, p[0]);
    bounds.minY = Math.min(bounds.minY, p[1]); bounds.maxY = Math.max(bounds.maxY, p[1]);
  }
  function pts(arr) {
    return arr.map(function (p) { grow(p); return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
  }
  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  // a solid box: top, left (+y) face, right (+x) face, with ink shading overlays
  function box(parent, x, y, z, w, d, h, cls, delay) {
    var g = el("g", { "class": "vvm-box " + (cls || "") }, parent);
    if (delay != null) g.style.setProperty("--d", delay + "s");
    var top = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    var left = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
    var right = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
    el("polygon", { points: pts(left), "class": "vvm-face" }, g);
    el("polygon", { points: pts(left), "class": "vvm-shade vvm-shade--l" }, g);
    el("polygon", { points: pts(right), "class": "vvm-face" }, g);
    el("polygon", { points: pts(right), "class": "vvm-shade vvm-shade--r" }, g);
    el("polygon", { points: pts(top), "class": "vvm-face vvm-top" }, g);
    return g;
  }

  // ink tag with cream type, used for VALUES / VISION / MISSION
  function tag(parent, p, text, cls) {
    var g = el("g", { "class": "vvm-tag " + (cls || "") }, parent);
    var w = text.length * 8.6 + 22;
    el("rect", { x: p[0] - w / 2, y: p[1] - 13, width: w, height: 26 }, g);
    var t = el("text", { x: p[0], y: p[1] + 4.5, "text-anchor": "middle" }, g);
    t.textContent = text;
    grow([p[0] - w / 2, p[1] - 13]); grow([p[0] + w / 2, p[1] + 13]);
    return g;
  }

  // value name: a cream chip floating above the block, with a short leader to its top face
  function chip(parent, p, text, delay) {
    var g = el("g", { "class": "vvm-word" }, parent);
    if (delay != null) g.style.setProperty("--d", delay + "s");
    var w = text.length * 9.4 + 24, cy = p[1] - 34;
    el("line", { x1: p[0], y1: p[1], x2: p[0], y2: cy + 13, "class": "vvm-chip-lead" }, g);
    el("circle", { cx: p[0], cy: p[1], r: 3, "class": "vvm-chip-dot" }, g);
    el("rect", { x: p[0] - w / 2, y: cy - 13, width: w, height: 26, "class": "vvm-chip" }, g);
    var t = el("text", { x: p[0], y: cy + 5, "text-anchor": "middle" }, g);
    t.textContent = text;
    grow([p[0] - w / 2, cy - 13]); grow([p[0] + w / 2, cy + 13]);
    return g;
  }

  function buildScene(stage) {
    bounds = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    var svg = el("svg", { "class": "vvm-svg", role: "img", "aria-labelledby": "vvm-title" });
    var title = el("title", { id: "vvm-title" }, svg);
    title.textContent = "Isometric diagram: three blocks of values on a base, a floating vision beacon above, a staircase mission climbing between them, and a loop of daily actions flowing back to the values.";

    var defs = el("defs", {}, svg);
    var mk = el("marker", { id: "vvm-arrow", viewBox: "0 0 10 10", refX: "6", refY: "5", markerWidth: "4.2", markerHeight: "4.2", orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", "class": "vvm-arrowhead" }, mk);

    // ground grid
    var grid = el("g", { "class": "vvm-grid" }, svg);
    for (var gx = -3; gx <= 10; gx++) el("line", lineAttrs(P(gx, -16, 0), P(gx, 8, 0)), grid);
    for (var gy = -16; gy <= 8; gy++) el("line", lineAttrs(P(-3, gy, 0), P(10, gy, 0)), grid);

    // ---- VISION (back): floating platform + beacon
    var vision = el("g", { "class": "vvm-vision" }, svg);
    var shadow = [P(0.6, -14, 0), P(6, -14, 0), P(6, -8.6, 0), P(0.6, -8.6, 0)];
    el("polygon", { points: pts(shadow), "class": "vvm-vshadow" }, vision);
    var vfloat = el("g", { "class": "vvm-vfloat" }, vision);
    box(vfloat, 0.6, -14, 5.6, 5.4, 5.4, 0.6, "vvm-c-plinth");
    box(vfloat, 2.8, -11.8, 6.2, 1, 1, 2.8, "vvm-c-vision");
    var gem = P(3.3, -11.3, 10.2);
    var beacon = el("g", { "class": "vvm-beacon" }, vfloat);
    for (var r = 0; r < 8; r++) {
      var a = (r / 8) * Math.PI * 2, r1 = 26, r2 = 46;
      el("line", {
        x1: gem[0] + Math.cos(a) * r1, y1: gem[1] + Math.sin(a) * r1,
        x2: gem[0] + Math.cos(a) * r2, y2: gem[1] + Math.sin(a) * r2, "class": "vvm-ray"
      }, beacon);
      grow([gem[0] + Math.cos(a) * r2, gem[1] + Math.sin(a) * r2]);
    }
    el("polygon", { points: pts([[gem[0], gem[1] - 22], [gem[0] + 14, gem[1]], [gem[0], gem[1] + 22], [gem[0] - 14, gem[1]]]), "class": "vvm-gem" }, beacon);
    el("polygon", { points: pts([[gem[0], gem[1] - 22], [gem[0] + 14, gem[1]], [gem[0], gem[1] + 22]]), "class": "vvm-shade vvm-shade--r" }, beacon);
    tag(vision, [gem[0] + 92, gem[1] - 6], "VISION", "vvm-tag--vision");

    // sightline from values up to vision (step 2)
    var sight = el("path", { d: "M" + P(2, 2, 3.0).join(",") + " L" + [gem[0], gem[1] + 26].join(","), "class": "vvm-sight" }, svg);

    // ---- MISSION: staircase climbing back (drawn back-to-front)
    var mission = el("g", { "class": "vvm-mission" }, svg);
    var steps = [];
    for (var i = 4; i >= 0; i--) {
      var y0 = -(i + 1) * 1.72, h = 1.1 + i * 1.1;
      box(mission, 2.2, y0, 0, 2, 1.72, h, "vvm-c-mission vvm-stair", i * 0.28);
      steps[i] = P(3.2, y0 + 0.86, h);
    }
    var mt = P(2.2, -6.9, 5.4);
    tag(mission, [mt[0] - 70, mt[1]], "MISSION", "vvm-tag--mission");

    // ---- VALUES (front): base platform + three blocks
    var values = el("g", { "class": "vvm-values" }, svg);
    box(values, 0, 0, 0, 6, 6, 0.6, "vvm-c-plinth vvm-base");
    var cubes = [
      { x: 0.9, y: 0.9, h: 3.0, w: "Trust" },
      { x: 3.5, y: 1.1, h: 2.0, w: "Quality" },
      { x: 1.3, y: 3.6, h: 1.2, w: "Growth" }
    ];
    cubes.forEach(function (c, n) {
      box(values, c.x, c.y, 0.6, 2, 2, c.h, "vvm-c-values vvm-cube", 0.25 + n * 0.3);
    });
    cubes.forEach(function (c, n) {
      var p = P(c.x + 1, c.y + 1, 0.6 + c.h);
      chip(values, p, c.w, 0.9 + n * 0.3);
    });
    tag(values, [P(0, 6, 0)[0] - 18, P(0, 6, 0)[1] + 34], "VALUES", "vvm-tag--values");

    // ---- daily-actions loop: from vision back down to the values (step 3+)
    var S = P(6, -10.5, 6.2), E = P(6.0, 2.3, 1.9);
    var c1 = [S[0] + 190, S[1] - 6], c2 = [E[0] + 210, E[1] + 30];
    [S, E, c1, c2].forEach(grow);
    var loopD = "M" + S.join(",") + " C" + c1.join(",") + " " + c2.join(",") + " " + E.join(",");
    var loop = el("g", { "class": "vvm-loop" }, svg);
    el("path", { d: loopD, "class": "vvm-loop-under" }, loop);
    el("path", { d: loopD, "class": "vvm-loop-line", "marker-end": "url(#vvm-arrow)" }, loop);
    var mid = [(S[0] + 3 * c1[0] + 3 * c2[0] + E[0]) / 8, (S[1] + 3 * c1[1] + 3 * c2[1] + E[1]) / 8];
    tag(loop, [mid[0] + 8, mid[1] + 2], "DAILY ACTIONS", "vvm-tag--loop");

    // traveler path: up the stairs, across the vision, back down the loop
    var d = "M" + P(3.2, 0.4, 0.6).join(",");
    steps.forEach(function (p) { d += " L" + p.join(","); });
    d += " L" + P(3.3, -10.6, 6.2).join(",") + " L" + S.join(",") + " C" + c1.join(",") + " " + c2.join(",") + " " + E.join(",");
    var travelPath = el("path", { d: d, "class": "vvm-travel-path" }, svg);
    var traveler = el("circle", { r: 7, "class": "vvm-traveler" }, svg);

    var pad = 28;
    svg.setAttribute("viewBox", [bounds.minX - pad, bounds.minY - pad, bounds.maxX - bounds.minX + pad * 2, bounds.maxY - bounds.minY + pad * 2].map(Math.round).join(" "));
    stage.appendChild(svg);
    return { svg: svg, travelPath: travelPath, traveler: traveler };
  }

  function lineAttrs(a, b) {
    return { x1: a[0].toFixed(1), y1: a[1].toFixed(1), x2: b[0].toFixed(1), y2: b[1].toFixed(1) };
  }

  function init(root) {
    var stage = root.querySelector("[data-vvm-stage]");
    var stepEls = root.querySelectorAll("[data-vvm-step]");
    var gotoBtns = root.querySelectorAll("[data-vvm-goto]");
    var pauseBtn = root.querySelector("[data-vvm-pause]");
    var scene = buildScene(stage);
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var step = 0, timer = null, playing = !reduce, inView = false, raf = null, t0 = 0;
    var len = scene.travelPath.getTotalLength();

    function setStep(n) {
      step = n;
      for (var i = 1; i <= 4; i++) root.classList.toggle("is-s" + i, reduce ? true : i <= n);
      root.setAttribute("data-step", n);
      stepEls.forEach(function (li, i) {
        var on = i === n - 1;
        li.classList.toggle("is-active", on);
        li.setAttribute("aria-hidden", on ? "false" : "true");
      });
      gotoBtns.forEach(function (b) {
        b.setAttribute("aria-current", Number(b.getAttribute("data-vvm-goto")) === n ? "step" : "false");
      });
    }

    function schedule() {
      clearTimeout(timer);
      if (!playing || !inView) return;
      timer = setTimeout(function () {
        if (step >= 4) {
          // reset the scene, then build again
          for (var i = 1; i <= 4; i++) root.classList.remove("is-s" + i);
          root.classList.add("is-reset");
          setTimeout(function () { root.classList.remove("is-reset"); setStep(1); schedule(); }, 700);
        } else {
          setStep(step + 1); schedule();
        }
      }, STEP_MS[step - 1]);
    }

    // the traveler only runs once the mission exists (step 3+)
    function tick(now) {
      if (!t0) t0 = now;
      var p = ((now - t0) % 6000) / 6000;
      var pt = scene.travelPath.getPointAtLength(p * len);
      scene.traveler.setAttribute("cx", pt.x.toFixed(1));
      scene.traveler.setAttribute("cy", pt.y.toFixed(1));
      raf = requestAnimationFrame(tick);
    }
    function startTravel() { if (!raf && !reduce) raf = requestAnimationFrame(tick); }
    function stopTravel() { if (raf) cancelAnimationFrame(raf); raf = null; }

    function setPlaying(v) {
      playing = v;
      root.classList.toggle("is-paused", !v);
      if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", v ? "false" : "true");
        pauseBtn.querySelector("[data-vvm-pause-label]").textContent = v ? "Pause" : "Play";
      }
      if (v && inView) { startTravel(); schedule(); } else { stopTravel(); clearTimeout(timer); }
    }

    gotoBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        setStep(Number(b.getAttribute("data-vvm-goto")));
        schedule();
      });
    });
    if (pauseBtn) pauseBtn.addEventListener("click", function () { setPlaying(!playing); });

    // play only while on screen
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (inView && step === 0) setStep(1);
        if (inView && playing) { startTravel(); schedule(); } else { stopTravel(); clearTimeout(timer); }
      }, { threshold: 0.35 }).observe(root);
    } else {
      inView = true; setStep(1); startTravel(); schedule();
    }

    if (reduce) {
      setStep(1);
      root.classList.add("is-reduced");
      if (pauseBtn) pauseBtn.hidden = true;
      var mid = scene.travelPath.getPointAtLength(len * 0.3);
      scene.traveler.setAttribute("cx", mid.x); scene.traveler.setAttribute("cy", mid.y);
    }
  }

  function boot() { document.querySelectorAll("[data-vvm]").forEach(init); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
