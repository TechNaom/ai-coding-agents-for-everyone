/*
  Renders the persistent chapter sidebar from assets/chapters-data.js.
  Mirrors the python-for-everyone navigation contract.
*/

(function () {
  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function isComplete(chapterId) {
    return !!(window.ACAFEProgress && window.ACAFEProgress.isComplete(chapterId));
  }

  function buildSidebarHtml(root, activeChapter) {
    const modules = window.ACAFE_MODULES || [];
    let html = `<a href="${root}index.html" class="sidebar-brand">AI Coding Agents for Everyone</a>`;
    html += `<span class="sidebar-subtitle">Visual, testable, engineering-first GenAI learning</span>`;

    modules.forEach((mod, index) => {
      const containsActive = mod.chapters.some((c) => c.id === activeChapter);
      const isOpen = containsActive || index === 0 ? "open" : "";
      const liveCount = mod.chapters.filter((c) => c.path).length;
      const totalCount = mod.chapters.length;
      html += `<details class="sidebar-module" ${isOpen}><summary><span>${escapeHtml(mod.title)}</span><em>${liveCount}/${totalCount}</em></summary>`;
      html += `<ul class="sidebar-chapter-list">`;
      mod.chapters.forEach((ch) => {
        const activeClass = ch.id === activeChapter ? "active" : "";
        if (ch.path) {
          const check = isComplete(ch.id) ? `<span class="sidebar-check">✓</span>` : `<span>${ch.num}.</span>`;
          html += `<li class="${activeClass} live"><a href="${root}${ch.path}">${check} <span>${escapeHtml(ch.title)}</span><em>Live</em></a>`;
          if (ch.subtopics && ch.subtopics.length) {
            html += `<ul class="sidebar-subtopic-list">`;
            ch.subtopics.forEach((sub) => {
              html += `<li><a href="${root}${ch.path}#${sub.id}">${escapeHtml(sub.title)}</a></li>`;
            });
            html += `</ul>`;
          }
          html += `</li>`;
        } else {
          html += `<li class="planned"><span class="soon"><span>${ch.num}. ${escapeHtml(ch.title)}</span><em>Soon</em></span></li>`;
        }
      });
      html += `</ul>`;
      if (mod.examPath) {
        html += `<a class="sidebar-exam-link" href="${root}${mod.examPath}">Module Written Exam</a>`;
      }
      html += `</details>`;
    });

    return html;
  }

  function wireMobileToggle() {
    const sidebar = document.getElementById("chapter-sidebar");
    const toggle = document.getElementById("sidebar-toggle");
    const scrim = document.getElementById("sidebar-scrim");
    if (!sidebar || !toggle || !scrim) return;

    function open() {
      sidebar.classList.add("open");
      scrim.classList.add("show");
      toggle.setAttribute("aria-expanded", "true");
    }

    function close() {
      sidebar.classList.remove("open");
      scrim.classList.remove("show");
      toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", () => {
      sidebar.classList.contains("open") ? close() : open();
    });
    scrim.addEventListener("click", close);
  }

  function init() {
    const sidebar = document.getElementById("chapter-sidebar");
    if (!sidebar) return;
    const root = sidebar.getAttribute("data-root") || "";
    const activeChapter = document.body.getAttribute("data-active-chapter") || "";
    sidebar.innerHTML = buildSidebarHtml(root, activeChapter);
    wireMobileToggle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();


/* ---- TechNaom star prompt (shared across the For Everyone courses) ----
   Adds a "Star" link with the live star count to the top bar, and a
   dismissible card at the end of every lesson. No pop-ups, no tracking. */
(function () {
  if (window.__tnStarCta) return;
  window.__tnStarCta = true;

  var HUB = "https://github.com/TechNaom/free-ai-courses";
  var seg = (location.pathname.split("/")[1] || "").trim();
  var repo = /github\.io$/.test(location.hostname) && seg ? seg : (document.documentElement.getAttribute("data-repo") || "");
  if (!repo) return;
  var url = "https://github.com/TechNaom/" + repo;

  var css =
    ".tn-star-link{display:inline-flex;align-items:center;gap:6px;font-weight:600}" +
    ".tn-star-count{font-size:.8em;padding:1px 7px;border-radius:999px;background:rgba(255,201,60,.18)}" +
    ".tn-star-card{margin:40px auto 24px;max-width:760px;padding:22px 24px;border-radius:14px;" +
    "background:var(--color-navy,#101B33);color:#fff;font-family:inherit;position:relative;line-height:1.5}" +
    ".tn-star-card h3{margin:0 0 6px;font-size:1.15rem;color:#fff}" +
    ".tn-star-card p{margin:0 0 14px;color:rgba(255,255,255,.82)}" +
    ".tn-star-card a.tn-btn{display:inline-block;margin:0 10px 8px 0;padding:9px 16px;border-radius:9px;" +
    "font-weight:600;text-decoration:none}" +
    ".tn-btn-star{background:var(--color-yellow,#FFC93C);color:#101B33}" +
    ".tn-btn-hub{border:1px solid rgba(255,255,255,.4);color:#fff}" +
    ".tn-star-close{position:absolute;top:10px;right:12px;background:none;border:0;color:rgba(255,255,255,.7);" +
    "font-size:20px;cursor:pointer;line-height:1}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  function fetchCount(cb) {
    var key = "tn-stars-" + repo;
    try {
      var cached = JSON.parse(sessionStorage.getItem(key) || "null");
      if (cached && Date.now() - cached.t < 3600000) return cb(cached.n);
    } catch (e) {}
    if (!window.fetch) return;
    fetch("https://api.github.com/repos/TechNaom/" + repo)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || typeof d.stargazers_count !== "number") return;
        try { sessionStorage.setItem(key, JSON.stringify({ n: d.stargazers_count, t: Date.now() })); } catch (e) {}
        cb(d.stargazers_count);
      })
      .catch(function () {});
  }

  function addNavLink() {
    var nav = document.querySelector("header nav, .top-bar nav, nav");
    if (!nav || nav.querySelector(".tn-star-link")) return;
    var a = document.createElement("a");
    a.href = url;
    a.className = "tn-star-link";
    a.target = "_blank";
    a.rel = "noopener";
    a.setAttribute("aria-label", "Star this course on GitHub");
    a.innerHTML = "&#9733; Star";
    nav.appendChild(a);
    fetchCount(function (n) {
      if (n < 1) return;
      var s = document.createElement("span");
      s.className = "tn-star-count";
      s.textContent = n;
      a.appendChild(s);
    });
  }

  function addCard() {
    var isLesson = /lesson|chapters\/|session|week/i.test(location.pathname);
    if (!isLesson) return;
    try { if (localStorage.getItem("tn-star-card-off-" + repo)) return; } catch (e) {}
    var host = document.querySelector("main") || document.body;
    var card = document.createElement("aside");
    card.className = "tn-star-card";
    card.setAttribute("aria-label", "Support this free course");
    card.innerHTML =
      '<button class="tn-star-close" aria-label="Hide this message">&times;</button>' +
      "<h3>Did this lesson help you?</h3>" +
      "<p>This course is free and always will be. A star on GitHub helps other learners find it, " +
      "and it tells us which lessons to build next.</p>" +
      '<a class="tn-btn tn-btn-star" target="_blank" rel="noopener" href="' + url + '">&#9733; Star on GitHub</a>' +
      '<a class="tn-btn tn-btn-hub" target="_blank" rel="noopener" href="' + HUB + '">See all free TechNaom courses</a>';
    card.querySelector(".tn-star-close").addEventListener("click", function () {
      card.remove();
      try { localStorage.setItem("tn-star-card-off-" + repo, "1"); } catch (e) {}
    });
    host.appendChild(card);
  }

  function run() { addNavLink(); addCard(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
  else run();
})();


/* Links to the author, on every page of the course: website, LinkedIn and GitHub. */
(function () {
  const LINKS = [
    ["My website", "https://manoharpapasani.pages.dev"],
    ["LinkedIn", "https://www.linkedin.com/in/manohar-papasani-b89916aa/"],
    ["GitHub", "https://github.com/TechNaom"],
  ];
  function authorLinks() {
    if (document.querySelector(".author-links")) return;
    const nav = document.createElement("nav");
    nav.className = "author-links";
    nav.setAttribute("aria-label", "Manohar Papasani online");
    nav.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 12px;padding:18px 16px 22px;font-size:16px;line-height:1.4";
    const who = document.createElement("span");
    who.textContent = "Follow Manohar Papasani:";
    nav.append(who);
    LINKS.forEach(([name, url]) => {
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener me";
      a.textContent = name;
      a.style.cssText = "display:inline-block;padding:9px 18px;border-radius:999px;background:#0b569b;color:#fff;font-weight:700;text-decoration:none";
      nav.append(a);
    });
    const footer = document.querySelector("footer.site-footer, footer");
    if (footer) footer.append(nav); else document.body.append(nav);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", authorLinks); else authorLinks();
})();
