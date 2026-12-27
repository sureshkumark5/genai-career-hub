/* GenAI Career Hub — renders /data/*.json. All text is inserted with textContent; only https links are rendered. */
(function () {
  "use strict";

  const DATA = {};
  const FILES = ["updates", "certifications", "techstack", "roadmap", "playbook", "sysdesign", "interview"];
  const view = document.getElementById("view");
  let scrollTarget = null;

  // ---------- helpers ----------
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined || v === false) continue;
        if (k === "class") node.className = v;
        else if (k === "href") { const u = safeUrl(v); if (u) node.setAttribute("href", u); }
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? "" : String(v));
      }
    }
    for (const c of children.flat(Infinity)) {
      if (c === null || c === undefined || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }
  function safeUrl(u) {
    try { const p = new URL(String(u)); return p.protocol === "https:" ? p.href : null; } catch (e) { return null; }
  }
  function link(url, text) {
    const u = safeUrl(url);
    return u ? el("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, text || hostOf(u)) : null;
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return "source"; } }
  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem(key) || "null");
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) { return null; }
  }
  function fitBadge(fit) {
    const cls = { "Top pick": "good", "Recommended": "", "Optional": "warn", "Skip": "bad" }[fit];
    return el("span", { class: "badge " + (cls === undefined ? "quiet" : cls) }, fit);
  }

  // ---------- views ----------
  function viewWeek() {
    const latest = (DATA.updates.entries || [])[0];
    if (!latest) return [el("p", { class: "empty" }, "No updates yet.")];
    const top = (DATA.certifications.items || []).filter(c => c.fit === "Top pick").slice(0, 3);
    return [
      el("h2", null, "Week of " + latest.week),
      el("p", { class: "lead" }, latest.headline),
      latest.careerAction ? el("div", { class: "callout" }, el("strong", null, "Your action this week"), latest.careerAction) : null,
      el("div", { class: "grid" }, (latest.items || []).map(it =>
        el("article", { class: "card" },
          el("span", { class: "badge" }, it.category),
          el("h3", null, it.title),
          el("p", null, it.summary),
          el("p", { class: "meta" }, link(it.url, "Source: " + hostOf(it.url)))
        )
      )),
      top.length ? el("h2", { style: "margin-top:28px" }, "Top certification picks") : null,
      top.length ? el("div", { class: "grid" }, top.map(certCard)) : null
    ];
  }

  function viewCareer() {
    const r = DATA.roadmap;
    const p = r.positioning || {};
    return [
      el("h2", null, "Positioning: " + (p.title || "")),
      el("p", { class: "lead" }, p.summary),
      el("div", { class: "card", style: "margin-bottom:20px" },
        el("h3", null, "Proof points to build and show"),
        el("ul", { class: "list" }, (p.proofPoints || []).map(x => el("li", null, x)))
      ),
      el("h2", null, "12-month plan"),
      el("p", { class: "lead" }, "Last reviewed " + r.lastReviewed + ". Adjusted as the weekly updates land."),
      el("div", { class: "timeline" }, (r.phases || []).map(ph =>
        el("div", { class: "card phase" },
          el("div", null, el("div", { class: "when" }, ph.name), el("div", { class: "theme" }, ph.theme)),
          el("ul", { class: "list" }, (ph.goals || []).map(g => el("li", null, g)))
        )
      )),
      el("h2", { style: "margin-top:28px" }, "Weekly habit"),
      el("ul", { class: "list" }, (r.weeklyHabits || []).map(h => el("li", null, h))),
      (r.videos || []).length ? el("h2", { style: "margin-top:28px" }, "Videos worth your time") : null,
      (r.videos || []).map(videoCard)
    ];
  }

  function stamp(url, at) {
    const m = /^(?:(\d+):)?(\d+):(\d{2})$/.exec(at || "");
    const u = safeUrl(url);
    if (!m || !u) return null;
    const secs = (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + (+m[3]);
    const t = new URL(u); t.searchParams.set("t", secs + "s");
    return link(t.href, at);
  }

  function videoCard(v) {
    return el("article", { class: "card", style: "margin-bottom:16px" },
      el("h3", null, link(v.url, v.title)),
      el("p", { class: "meta" }, [v.speaker, v.length, v.added ? "added " + v.added : null].filter(Boolean).join(" · ")),
      el("ul", { class: "list" }, (v.takeaways || []).map(t => el("li", null, stamp(v.url, t.at), t.at ? " " : null, t.text))),
      (v.books || []).length ? el("p", null, el("strong", null, "Books mentioned: "),
        v.books.map((b, i) => [i ? "; " : "", b.title, b.at ? " (" : null, b.at ? stamp(v.url, b.at) : null, b.at ? ")" : null])) : null,
      v.booksNote ? el("p", { class: "meta" }, v.booksNote) : null,
      v.forYou ? el("div", { class: "callout" }, el("strong", null, "For you"), v.forYou) : null
    );
  }

  function certCard(c) {
    const doneKey = "done:" + c.id;
    const done = !!store(doneKey);
    const card = el("article", { class: "card" + (c.fit === "Top pick" ? " highlight" : "") + (done ? " is-done" : "") },
      el("div", null, fitBadge(c.fit), el("span", { class: "badge " + (c.free ? "good" : "quiet") }, c.free ? "Free" : c.cost), el("span", { class: "badge quiet" }, c.vendor)),
      el("h3", { style: "margin-top:8px" }, c.name),
      el("p", { class: "meta" }, [c.code, c.level].filter(Boolean).join(" · ")),
      el("p", { class: "meta" }, "Status: " + c.status),
      el("p", null, c.why),
      c.prep ? el("p", { class: "meta" }, "Prep: " + c.prep) : null,
      el("p", { class: "meta" }, link(c.url, "Official page"), (c.sources || []).length ? " · " : null,
        (c.sources || []).map((s, i) => [i ? ", " : "", link(s, "source " + (i + 1))]))
    );
    const box = el("input", { type: "checkbox", "aria-label": "Mark " + c.name + " as done" });
    box.checked = done;
    box.addEventListener("change", () => { store(doneKey, box.checked); card.classList.toggle("is-done", box.checked); });
    card.append(el("label", { class: "done-toggle" }, box, "Done (saved in this browser)"));
    return card;
  }

  function viewCerts() {
    const items = (DATA.certifications.items || []).slice().sort((a, b) => a.priority - b.priority);
    const filters = [
      ["All", () => true], ["Top picks", c => c.fit === "Top pick"], ["Free", c => c.free],
      ["AWS", c => c.vendor === "AWS"], ["Exams", c => c.type === "certification"], ["Skip", c => c.fit === "Skip"]
    ];
    const grid = el("div", { class: "grid" });
    const bar = el("div", { class: "filters", role: "group", "aria-label": "Filter certifications" });
    function apply(i) {
      [...bar.children].forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      grid.replaceChildren(...items.filter(filters[i][1]).map(certCard));
    }
    filters.forEach(([label], i) => bar.append(el("button", { type: "button", onclick: () => apply(i) }, label)));
    apply(0);
    return [
      el("h2", null, "Certifications and free credentials"),
      el("p", { class: "lead" }, "Ranked for a principal engineer leading Amazon Connect and a GenAI CoE on AWS. Verified " + DATA.certifications.lastVerified + "; prices in USD and can change, so confirm on the official page before booking."),
      bar, grid
    ];
  }

  function viewRadar() {
    const t = DATA.techstack;
    return [
      el("h2", null, "Tech radar"),
      el("p", { class: "lead" }, "Adopt: use by default. Trial: use on real projects with care. Assess: watch and prototype. Hold: avoid for new work. Verified " + t.lastVerified + "."),
      el("div", { class: "radar" }, (t.rings || []).map(ring =>
        el("div", { class: "ring " + ring.toLowerCase() },
          el("h3", null, ring),
          (t.items || []).filter(i => i.ring === ring).map(i =>
            el("div", { class: "card" },
              el("span", { class: "badge quiet" }, i.area),
              el("h3", { style: "margin-top:6px" }, i.url ? link(i.url, i.name) : i.name),
              el("p", null, i.what),
              el("p", { class: "meta" }, i.why)
            )
          )
        )
      ))
    ];
  }

  function viewPlaybook() {
    const p = DATA.playbook;
    return [
      el("h2", null, "Enterprise GenAI playbook"),
      el("p", { class: "lead" }, p.intro + (p.lastReviewed ? " Reviewed " + p.lastReviewed + "." : "")),
      el("h3", null, "Reference architecture: six layers"),
      el("div", { class: "layers" }, (p.layers || []).map((l, i) =>
        el("div", { class: "layer" }, el("span", { class: "num" }, String(i + 1)), el("div", null, el("strong", null, l.name), el("div", { class: "meta" }, l.detail)))
      )),
      el("h3", { style: "margin-top:16px" }, "Trust services that span every layer"),
      el("div", { class: "chips" }, (p.trust || []).map(t => el("span", { class: "badge" }, t))),
      el("h2", null, "Blueprints"),
      el("div", { class: "grid" }, (p.blueprints || []).map(b =>
        el("article", { class: "card" },
          el("span", { class: "badge" }, "Blueprint " + b.id),
          el("h3", { style: "margin-top:6px" }, b.name),
          el("p", null, el("strong", null, b.point)),
          el("div", { class: "flow" }, (b.flow || []).map((s, i) => [i ? el("span", { class: "arrow", "aria-hidden": "true" }, "→") : null, el("span", { class: "step" }, s)])),
          el("ul", { class: "list" }, (b.notes || []).map(n => el("li", null, n)))
        )
      )),
      el("h2", { style: "margin-top:28px" }, "Production readiness checklist"),
      el("ul", { class: "list" }, (p.checklist || []).map(c => el("li", null, c))),
      p.docNote ? el("p", { class: "meta", style: "margin-top:16px" }, p.docNote) : null
    ];
  }

  function viewSysdesign() {
    const s = DATA.sysdesign;
    const groups = s.groups || [];
    const allTopics = groups.flatMap(g => g.topics || []);
    const keyOf = t => "studied:" + t.id;
    const isAdded = (g, t) => !!(g.added || t.added);
    const filters = [
      ["All topics", () => true],
      ["From the roadmap", (g, t) => !isAdded(g, t)],
      ["Added for your move", (g, t) => isAdded(g, t)],
      ["Not studied yet", (g, t) => !store(keyOf(t))]
    ];
    const progress = el("p", { class: "meta sd-progress" });
    const bar = el("div", { class: "filters", role: "group", "aria-label": "Filter system design topics" });
    const list = el("div", { class: "sd-groups" });
    let current = 0;

    function refreshCounts() {
      const done = allTopics.filter(t => store(keyOf(t))).length;
      progress.textContent = done + " of " + allTopics.length + " topics studied (saved in this browser)";
      list.querySelectorAll("[data-group]").forEach(node => {
        const g = groups.find(x => x.id === node.dataset.group);
        const n = (g.topics || []).filter(t => store(keyOf(t))).length;
        node.textContent = n + " of " + (g.topics || []).length + " studied";
      });
    }

    function topicCard(g, t) {
      const done = !!store(keyOf(t));
      const box = el("input", { type: "checkbox", "aria-label": "Mark " + t.name + " as studied" });
      box.checked = done;
      const card = el("article", { class: "card sd-topic" + (done ? " is-done" : "") },
        isAdded(g, t) ? el("span", { class: "badge good" }, "Added for you") : null,
        el("h3", { style: "margin-top:6px" }, t.name),
        el("p", null, t.what),
        el("p", null, el("strong", null, "Enterprise angle: "), t.why),
        el("p", { class: "sd-ask" }, el("strong", null, "Interview: "), t.ask),
        el("p", { class: "meta" }, link(t.url, "Read: " + hostOf(t.url)))
      );
      box.addEventListener("change", () => {
        store(keyOf(t), box.checked);
        card.classList.toggle("is-done", box.checked);
        refreshCounts();
      });
      card.append(el("label", { class: "done-toggle" }, box, "Studied"));
      return card;
    }

    function apply(i) {
      current = i;
      [...bar.children].forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      const nodes = [];
      groups.forEach((g, gi) => {
        const shown = (g.topics || []).filter(t => filters[i][1](g, t));
        if (!shown.length) return;
        nodes.push(el("details", { class: "card sd-group", open: gi === 0 || i !== 0 },
          el("summary", null,
            el("span", { class: "sd-num" }, String(gi + 1)),
            el("span", { class: "sd-title" }, g.name),
            g.added ? el("span", { class: "badge good" }, "Added") : null,
            el("span", { class: "meta", "data-group": g.id })
          ),
          g.why ? el("p", { class: "lead", style: "margin:8px 0 12px" }, g.why) : null,
          el("div", { class: "grid" }, shown.map(t => topicCard(g, t)))
        ));
      });
      list.replaceChildren(...(nodes.length ? nodes : [el("p", { class: "empty" }, "Nothing here. Every topic in this filter is studied.")]));
      refreshCounts();
    }
    filters.forEach(([label], i) => bar.append(el("button", { type: "button", onclick: () => apply(i) }, label)));
    apply(current);

    function seeAlso(id) {
      const a = document.createElement("a");
      a.href = "#interview";
      a.textContent = "Design " + id + " on Interview prep";
      a.addEventListener("click", () => { scrollTarget = "design-" + id; });
      return el("p", { class: "meta" }, "Worked answer: ", a);
    }

    return [
      el("h2", null, "System design roadmap"),
      el("p", { class: "lead" }, s.intro + " Reviewed " + s.lastReviewed + "."),
      (s.principalLens || []).length ? el("div", { class: "callout" },
        el("strong", null, "How to answer at principal level"),
        el("ol", { class: "list" }, s.principalLens.map(x => el("li", null, x)))) : null,
      bar, progress, list,
      el("h2", { style: "margin-top:28px" }, "Practice problems"),
      el("p", { class: "lead" }, "The roadmap's classic problems, each given a contact center or GenAI twist, plus problems built for your target roles. Answer aloud with the framework on Interview prep."),
      el("div", { class: "grid" }, (s.problems || []).map(p =>
        el("article", { class: "card" },
          el("span", { class: "badge" + (p.added ? " good" : "") }, p.added ? "Contact center and GenAI" : "Classic, with a twist"),
          el("h3", { style: "margin-top:6px" }, p.title),
          el("p", null, p.prompt),
          el("div", { class: "chips", style: "margin:8px 0" }, (p.focus || []).map(f => el("span", { class: "badge quiet" }, f))),
          p.seeAlso ? seeAlso(p.seeAlso) : null
        )
      ))
    ];
  }

  function viewInterview() {
    const d = DATA.interview;
    const qs = d.questions || [];
    const cats = ["All"].concat([...new Set(qs.map(q => q.category))]);
    const list = el("div", { class: "qa-list" });
    const bar = el("div", { class: "filters", role: "group", "aria-label": "Filter questions" });
    function qCard(q) {
      const key = "practiced:" + q.id;
      const done = !!store(key);
      const box = el("input", { type: "checkbox", "aria-label": "Mark " + q.q + " as practised" });
      box.checked = done;
      const card = el("details", { class: "card qa" + (done ? " is-done" : "") },
        el("summary", null,
          el("span", { class: "badge" }, q.category), el("span", { class: "badge quiet" }, q.level),
          el("span", { class: "qa-q" }, q.q)),
        el("p", null, el("strong", null, "Level-3 answer: "), q.answer),
        (q.followUps || []).length ? el("div", null, el("strong", null, "Likely follow-ups"),
          el("ul", { class: "list" }, q.followUps.map(f => el("li", null, f)))) : null
      );
      box.addEventListener("change", () => { store(key, box.checked); card.classList.toggle("is-done", box.checked); });
      card.append(el("label", { class: "done-toggle" }, box, "Practised aloud (saved in this browser)"));
      return card;
    }
    function apply(i) {
      [...bar.children].forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      list.replaceChildren(...qs.filter(q => i === 0 || q.category === cats[i]).map(qCard));
    }
    cats.forEach((c, i) => bar.append(el("button", { type: "button", onclick: () => apply(i) }, c)));
    apply(0);

    function design(x) {
      return el("article", { class: "card design", id: "design-" + x.id },
        el("span", { class: "badge" }, "Design " + x.id),
        el("h3", { style: "margin-top:6px" }, x.title),
        el("p", { class: "prompt" }, el("strong", null, "Interview prompt: "), x.prompt),
        el("div", { class: "chips" }, (x.requirements || []).map(r => el("span", { class: "badge quiet" }, r))),
        el("div", { class: "arch", role: "img", "aria-label": "Architecture for " + x.title },
          (x.lanes || []).map(l => el("div", { class: "lane" },
            el("div", { class: "lane-name" }, l.name),
            el("div", { class: "lane-items" }, (l.items || []).map(it => el("span", { class: "box" }, it)))
          ))
        ),
        el("div", { class: "design-cols" },
          el("div", null, el("strong", null, "Request flow"), el("ol", { class: "list" }, (x.flow || []).map(f => el("li", null, f)))),
          el("div", null,
            el("strong", null, "Trade-offs to discuss"), el("ul", { class: "list" }, (x.tradeoffs || []).map(t => el("li", null, t))),
            el("strong", { style: "display:block;margin-top:10px" }, "Metrics"), el("ul", { class: "list" }, (x.metrics || []).map(m => el("li", null, m))))
        ),
        x.probe ? el("div", { class: "callout", style: "margin:12px 0 0" }, el("strong", null, "What interviewers probe"), x.probe) : null
      );
    }

    return [
      el("h2", null, "GenAI interview prep"),
      el("p", { class: "lead" }, d.intro + " Reviewed " + d.lastReviewed + "."),
      el("h3", null, "Whiteboard answer framework"),
      el("div", { class: "layers", style: "margin-bottom:24px" }, (d.framework || []).map((f, i) =>
        el("div", { class: "layer" }, el("span", { class: "num" }, String(i + 1)), el("div", null, el("strong", null, f.step), el("div", { class: "meta" }, f.detail)))
      )),
      (d.videos || []).length ? el("h2", null, "Interview videos") : null,
      el("div", { class: "grid", style: "margin-bottom:24px" }, (d.videos || []).map(v =>
        el("article", { class: "card" },
          el("span", { class: "badge quiet" }, v.kind || "Video"),
          el("h3", { style: "margin-top:6px" }, link(v.url, v.title)),
          v.added ? el("p", { class: "meta" }, "Added " + v.added) : null,
          v.note ? el("p", null, v.note) : null
        )
      )),
      el("h2", null, "Questions with model answers"),
      el("p", { class: "lead" }, "Answer aloud first, then open the card to compare. Tick the ones you have practised."),
      bar, list,
      el("h2", { style: "margin-top:28px" }, "Use-case system designs"),
      el("p", { class: "lead" }, "Each design shows the layers top to bottom, one request traced end to end, and the trade-offs to raise before the interviewer does."),
      (d.designs || []).map(design)
    ];
  }

  function viewArchive() {
    const entries = DATA.updates.entries || [];
    return [
      el("h2", null, "All weekly updates"),
      el("p", { class: "lead" }, entries.length + " week(s) logged, newest first."),
      entries.map(e => el("div", { class: "card", style: "margin-bottom:14px" },
        el("h3", null, "Week of " + e.week),
        el("p", { class: "meta" }, e.headline),
        (e.items || []).map(it => el("div", { class: "update-item" },
          el("span", { class: "badge" }, it.category), el("strong", null, it.title),
          el("p", { class: "meta" }, it.summary, " ", link(it.url, "Source"))
        ))
      ))
    ];
  }

  const VIEWS = { week: viewWeek, career: viewCareer, certs: viewCerts, radar: viewRadar, playbook: viewPlaybook, sysdesign: viewSysdesign, interview: viewInterview, archive: viewArchive };

  function route() {
    const key = (location.hash || "#week").slice(1);
    const name = VIEWS[key] ? key : "week";
    document.querySelectorAll(".tabs a").forEach(a => {
      if (a.dataset.tab === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    view.replaceChildren(...VIEWS[name]().flat().filter(Boolean));
    const target = scrollTarget && document.getElementById(scrollTarget);
    scrollTarget = null;
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
  }

  Promise.all(FILES.map(f => fetch("data/" + f + ".json", { cache: "no-cache" }).then(r => {
    if (!r.ok) throw new Error(f + ".json: HTTP " + r.status);
    return r.json();
  }).then(j => { DATA[f] = j; })))
    .then(() => {
      const latest = (DATA.updates.entries || [])[0];
      document.getElementById("updated").textContent = latest ? "Last updated " + latest.week : "";
      window.addEventListener("hashchange", route);
      route();
    })
    .catch(err => {
      view.replaceChildren(el("p", { class: "empty" }, "Could not load data. " + err.message));
    });
})();
