/*
  Moving pictures for a lesson, one small step at a time. Needs assets/iso.js and assets/soft.css.

  A flow: one small card travels from stop to stop.
    <figure class="flow"><script type="application/json">
      {"title":"...","stops":[{"art":"mail","name":"A new mail","col":0,"lane":0}],"links":[[0,1]],
       "steps":[{"at":0,"card":"Win a car!","lit":[0],"names":{"2":"..."},"say":"One short sentence."}]}
    </script></figure>
  A question for the learner:
    <div class="pick"><script type="application/json">{"q":"...","options":["...","..."],"right":0,"yes":"...","no":"..."}</script></div>

  On a wide screen a flow goes from left to right, on a phone from top to bottom. 
  It plays once when the learner reaches it, with a Pause button. The road in use lights up and its dots run from one stop to the next.
  Back and Next stop the playing. A learner who asked the computer for less movement gets still pictures and presses Next.
*/
(function () {
  const { box, PAL, DEFS, robot, THINGS, esc } = window.Iso;
  const phone = matchMedia("(max-width: 640px)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  let serial = 0;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const read = (holder) => JSON.parse(holder.querySelector('script[type="application/json"]').textContent);
  // the drawings share names for their colours; every picture gets names of its own
  const own = (svg, n) => svg.replace(/id="([\w-]+)"/g, `id="$1-${n}"`).replace(/url\(#([\w-]+)\)/g, `url(#$1-${n})`);
  const art = (name) => (name === "robot" ? `<g transform="translate(0 -4) scale(.5)">${robot("r")}</g>` : `<g transform="scale(.92)">${(THINGS[name] || THINGS.star)()}</g>`);

  function flow(holder) {
    const f = read(holder), n = ++serial, last = f.steps.length - 1;
    const cols = Math.max(...f.stops.map((s) => s.col || 0)) + 1, step = cols > 3 ? 390 : 455;
    let now = 0, timer = 0, playing = false, seen = false;
    const head = make("figcaption", "flow-title", f.title), stage = make("div", "flow-stage"), way = make("p", "flow-way"), say = make("p", "flow-say"), bar = make("div", "flow-bar"),
      back = make("button", "flow-back", "Back"), next = make("button", "flow-next", "Next"), play = make("button", "flow-play", "Play"), count = make("span", "flow-count");
    back.type = next.type = play.type = "button"; say.setAttribute("aria-live", "polite");
    bar.append(back, play, count, next); holder.append(head, stage, way, say, bar);
    // the move that brought the card here: the last step that stood at another stop
    const from = (i) => { const to = f.steps[i].at; if (to == null) return null; for (let k = i - 1; k >= 0; k--) { const a = f.steps[k].at; if (a != null && a !== to) return a; } return null; };
    const name = (i, s) => (s.names || {})[i] || f.stops[i].name;
    // on a phone a third lane would make everything tiny, so it goes one row lower, between the first two
    const wideCols = new Set(f.stops.filter((s) => (s.lane || 0) > 1).map((s) => s.col || 0));
    const row = (c, l) => c + [...wideCols].filter((w) => w < c).length + (l > 1 ? 1 : 0);
    const place = (s) => { const c = s.col || 0, l = s.lane || 0, w = f.tall ? 440 : 340; return phone.matches ? [l > 1 ? w / 2 : l * w, row(c, l) * 400] : [c * step, l * (f.tall ? 400 : 310)]; };

    function draw() {
      const at = f.stops.map(place), xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
      const real = Math.max(...xs) - Math.min(...xs) + 390, wide = Math.max(real, phone.matches ? 620 : 0), left = Math.min(...xs) - 195 - (wide - real) / 2, top = Math.min(...ys) - 265, high = Math.max(...ys) - top + 135;
      const road = (a, b, d) => `<g class="road" data-road="${a}-${b}"><path class="link" marker-end="url(#tip)" d="${d}"/><path class="glow" d="${d}"/><path class="run" marker-end="url(#tip-on)" d="${d}"/></g>`;
      const line = ([a, b, bend]) => {
        const [x1, y1] = at[a], [x2, y2] = at[b], d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
        const dx = x2 - x1, dy = y2 - y1, sx = Math.sign(dx), sy = Math.sign(dy), down = Math.abs(dy) > Math.abs(dx);
        const p = down ? [x1 + ux * 60, y1 + (sy > 0 ? 132 : -190)] : [x1 + sx * 172, y1 - 10 + uy * 60], q = down ? [x2 - ux * 60, y2 + (sy > 0 ? -176 : 142)] : [x2 - sx * 176, y2 - 10 - uy * 60];
        if (bend) { // the way back of a loop
          const r = phone.matches ? 172 : 0, h = phone.matches ? 0 : 232;
          return road(a, b, `M${x1 + r} ${y1 - h * .9} C${x1 + r * 1.1} ${y1 - h * 1.12} ${x2 + r * 1.1} ${y2 - h * 1.12} ${x2 + r} ${y2 - h * .86}`);
        }
        return road(a, b, `M${p} L${q}`);
      };
      stage.innerHTML = own(`<svg viewBox="${left} ${top} ${wide} ${high}" role="img" aria-label="${esc(f.title)}">${DEFS}
        <defs><marker id="tip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.500" markerHeight="4.500" orient="auto"><path d="M1 1L8 5L1 9" fill="none" stroke="#7a9ae0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></marker><marker id="tip-on" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.500" markerHeight="4.500" orient="auto"><path d="M1 1L8 5L1 9" fill="none" stroke="#7a3ff0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>
        ${(f.links || []).map(line).join("")}
        ${f.stops.map((s, i) => `<g transform="translate(${at[i]})"><g class="stop" data-stop="${i}">${box(100, 0, 0, -.22, 1.9, 1.9, .22, PAL.floor)}${art(s.art)}</g>
          <g class="name" data-name="${i}" transform="translate(0 100)"><rect rx="24" height="48" y="-24"/><text text-anchor="middle" y="9">${esc(s.name)}</text></g></g>`).join("")}
        <g class="packet"><rect rx="16" height="56" y="-28"/><text text-anchor="middle" y="10"></text></g></svg>`, n);
      stage.classList.add("still"); show(); requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove("still")));  // a new drawing does not fly in
    }
    const fitBox = (g, pad) => { const t = g.querySelector("text"), r = g.querySelector("rect"), w = Math.max(70, t.getComputedTextLength() + pad); r.setAttribute("width", w); r.setAttribute("x", -w / 2); return w; };

    function show() {
      const s = f.steps[now], lit = s.lit || (s.at == null ? [] : [s.at]), svg = stage.querySelector("svg");
      svg.querySelectorAll(".stop").forEach((g, i) => { g.classList.toggle("on", lit.includes(i)); g.classList.toggle("off", (s.off || []).includes(i)); });
      svg.querySelectorAll(".name").forEach((g, i) => { g.querySelector("text").textContent = (s.names || {})[i] || f.stops[i].name; g.classList.toggle("on", lit.includes(i)); fitBox(g, 36); });
      const a = from(now), moved = a != null && f.steps[now].at != null;
      svg.querySelectorAll(".road").forEach((g) => g.classList.toggle("live", moved && g.dataset.road === `${a}-${s.at}`));
      way.replaceChildren(...(moved ? [make("b", "", name(a, s)), make("span", "", " → "), make("b", "", name(s.at, s))] : s.at != null ? [make("span", "", "Start: "), make("b", "", name(s.at, s))] : [make("span", "", "Look at the whole picture")]));
      const p = svg.querySelector(".packet"); p.classList.toggle("hidden", s.at == null || !s.card);
      if (s.at != null) {
        const [x, y] = place(f.stops[s.at]);
        p.querySelector("text").textContent = s.card || "";
        const w = fitBox(p, 44), v = svg.viewBox.baseVal, inside = Math.min(Math.max(x, v.x + w / 2 + 6), v.x + v.width - w / 2 - 6);
        p.style.transform = `translate(${inside}px, ${y - (phone.matches ? 205 : 222)}px)`;
      }
      say.textContent = s.say; count.textContent = `Step ${now + 1} of ${f.steps.length}`;
      back.disabled = now === 0; next.textContent = now === last ? "Start again" : "Next";
    }
    const label = () => { play.textContent = playing ? "Pause" : now === last ? "Play again" : "Play"; };
    const stop = () => { clearTimeout(timer); playing = false; say.setAttribute("aria-live", "polite"); label(); };
    const wait = () => 2200 + f.steps[now].say.length * 55; // time to look, and time to read
    const tick = () => { if (now === last) return stop(); now++; show(); label(); timer = setTimeout(tick, wait()); };
    const run = () => { if (now === last) { now = 0; show(); } playing = true; say.setAttribute("aria-live", "off"); label(); timer = setTimeout(tick, wait()); };
    play.onclick = () => { seen = true; if (playing) stop(); else run(); };
    next.onclick = () => { seen = true; stop(); now = now === last ? 0 : now + 1; show(); label(); };
    back.onclick = () => { seen = true; stop(); if (now) { now--; show(); label(); } if (!now) next.focus(); };
    if (window.IntersectionObserver) new IntersectionObserver((e) => { // plays once when it comes into view, rests when it leaves
      const here = e[e.length - 1].isIntersecting;
      if (here && !seen && !calm.matches) { seen = true; run(); } else if (!here && playing) stop();
    }, { threshold: .55 }).observe(stage);
    phone.addEventListener("change", draw);
    draw(); if (document.fonts) document.fonts.ready.then(draw);
  }

  function pick(holder) {
    const d = read(holder), q = make("p", "pick-q", d.q), row = make("div", "pick-row"), said = make("p", "pick-said");
    said.setAttribute("aria-live", "polite"); row.setAttribute("role", "group"); row.setAttribute("aria-label", d.q);
    const all = d.options.map((o, i) => { const b = make("button", "", o); b.type = "button";
      b.onclick = () => { const ok = i === d.right; all.forEach((x) => x.classList.remove("wrong")); b.classList.add(ok ? "right" : "wrong"); if (ok) all.forEach((x) => { x.disabled = x !== b; }); said.textContent = ok ? d.yes : d.no; said.className = "pick-said " + (ok ? "good" : "again"); };
      return b; });
    row.append(...all); holder.append(q, row, said);
  }

  function pictures() { // <span class="art" data-art="book"></span>: one still drawing
    document.querySelectorAll(".art[data-art]").forEach((e) => { e.innerHTML = own(`<svg viewBox="-120 -200 240 290" aria-hidden="true">${DEFS}${box(100, 0, 0, -.2, 1.25, 1.25, .2, PAL.floor)}<g transform="scale(.82)">${art(e.dataset.art)}</g></svg>`, ++serial); });
  }
  const start = () => { document.querySelectorAll(".flow").forEach(flow); document.querySelectorAll(".pick").forEach(pick); pictures(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
