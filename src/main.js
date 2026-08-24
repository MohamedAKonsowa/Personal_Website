/* Interactive systems portfolio */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

if (window.lucide) lucide.createIcons();

/* ── Custom cursor ── */
const cursorDot = document.getElementById("cursorDot");
const cursorRing = document.getElementById("cursorRing");
if (finePointer && !reduceMotion && cursorDot && cursorRing) {
  document.body.classList.add("has-cursor");
  let x = 0, y = 0, rx = 0, ry = 0;
  window.addEventListener("mousemove", (e) => {
    x = e.clientX;
    y = e.clientY;
    cursorDot.style.left = x + "px";
    cursorDot.style.top = y + "px";
  });
  const tickCursor = () => {
    rx += (x - rx) * 0.18;
    ry += (y - ry) * 0.18;
    cursorRing.style.left = rx + "px";
    cursorRing.style.top = ry + "px";
    requestAnimationFrame(tickCursor);
  };
  tickCursor();
  document.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("mouseenter", () => document.body.classList.add("cursor-hover"));
    el.addEventListener("mouseleave", () => document.body.classList.remove("cursor-hover"));
  });
}

/* ── Nav ── */
const navbar = document.getElementById("navbar");
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
window.addEventListener("scroll", () => {
  navbar.classList.toggle("scrolled", window.scrollY > 12);
  const progress = document.getElementById("scrollProgress");
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
});
navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
});
navLinks.querySelectorAll("a").forEach((a) => {
  a.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", (e) => {
    const id = anchor.getAttribute("href");
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });
});

const sections = document.querySelectorAll("section[id]");
const spyLinks = document.querySelectorAll(".nav-links a");
const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    spyLinks.forEach((l) => l.classList.remove("active"));
    const link = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
    if (link) link.classList.add("active");
  });
}, { threshold: 0.35 });
sections.forEach((s) => spy.observe(s));

/* ── Terminal ── */
const terminalBody = document.getElementById("terminalBody");
const lines = [
  { html: '<span class="prompt">$</span> whoami' },
  { html: "mohamed.konsowa" },
  { html: '<span class="prompt">$</span> role --focus' },
  { html: "backend · cloud · ai systems" },
  { html: '<span class="prompt">$</span> thesis' },
  { html: "software + cloud + ai are intertwining" },
  { html: '<span class="prompt">$</span> status' },
  { html: '<span class="ok">AVAILABLE</span>  full-time SDE  ·  aug 2026' },
  { html: '<span class="prompt">$</span> stack --core' },
  { html: "python  fastapi  gcp  terraform  mcp  rag  pytorch  unreal" },
];

async function typeTerminal() {
  if (!terminalBody) return;
  if (reduceMotion) {
    terminalBody.innerHTML = lines.map((l) => l.html).join("\n") + '\n<span class="caret"></span>';
    return;
  }
  terminalBody.innerHTML = "";
  for (const line of lines) {
    const wrap = document.createElement("div");
    terminalBody.appendChild(wrap);
    const raw = line.html;
    if (raw.includes("<")) {
      wrap.innerHTML = raw;
      await wait(180);
    } else {
      for (let i = 0; i < raw.length; i++) {
        wrap.textContent = raw.slice(0, i + 1);
        await wait(16);
      }
    }
    await wait(220);
  }
  const caret = document.createElement("span");
  caret.className = "caret";
  terminalBody.appendChild(caret);
}
function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
typeTerminal();

/* ── Particle network ── */
const canvas = document.getElementById("particleCanvas");
if (canvas && !reduceMotion) {
  const ctx = canvas.getContext("2d");
  let nodes = [];
  const resize = () => {
    canvas.width = canvas.offsetWidth * devicePixelRatio;
    canvas.height = canvas.offsetHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    const count = Math.min(70, Math.floor((w * h) / 18000));
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
    }));
  };
  resize();
  window.addEventListener("resize", resize);
  const loop = () => {
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    ctx.clearRect(0, 0, w, h);
    nodes.forEach((n) => {
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;
      ctx.beginPath();
      ctx.fillStyle = "rgba(62, 224, 176, 0.45)";
      ctx.arc(n.x, n.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    });
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const d = Math.hypot(dx, dy);
        if (d < 130) {
          ctx.strokeStyle = `rgba(62, 224, 176, ${0.12 * (1 - d / 130)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(loop);
  };
  loop();
}

/* ── Topology ── */
const topo = document.getElementById("topo");
const topoTip = document.getElementById("topoTip");
if (topo) {
  topo.querySelectorAll(".topo-node").forEach((node) => {
    const activate = () => {
      topo.querySelectorAll(".topo-node").forEach((n) => n.classList.remove("active"));
      node.classList.add("active");
      topoTip.textContent = node.dataset.tip;
    };
    node.addEventListener("mouseenter", activate);
    node.addEventListener("focus", activate);
    node.addEventListener("click", activate);
  });
}

/* ── Count up ── */
const countObs = new IntersectionObserver((entries, obs) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = parseFloat(el.dataset.target);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const suffix = el.dataset.suffix || "";
    const start = performance.now();
    const dur = reduceMotion ? 0 : 1100;
    const step = (now) => {
      const t = dur ? Math.min(1, (now - start) / dur) : 1;
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    obs.unobserve(el);
  });
}, { threshold: 0.6 });
document.querySelectorAll(".count-up").forEach((el) => countObs.observe(el));

/* ── Skill constellation ── */
const skills = [
  { name: "C++", orbit: "Languages", blurb: "Contest-grade algorithms — ECPC finalist language." },
  { name: "Python", orbit: "Languages", blurb: "Pipelines, FastAPI services, and ML training loops." },
  { name: "Java", orbit: "Languages", blurb: "OOP and large-system coursework." },
  { name: "FastAPI", orbit: "Backend", blurb: "Async APIs for RAG ingestion and retrieval." },
  { name: "Node.js", orbit: "Backend", blurb: "Express microservices and tool servers." },
  { name: "Microservices", orbit: "Backend", blurb: "Isolated Cloud Run services, independent deploys." },
  { name: "JWT", orbit: "Backend", blurb: "AuthN/Z on the Model Context Protocol template." },
  { name: "GCP", orbit: "Cloud", blurb: "Cloud Run, Cloud SQL, Monitoring, Logging." },
  { name: "Terraform", orbit: "Cloud", blurb: "IaC for DEV/QA/PROD uptime, alerts, dashboards." },
  { name: "Docker", orbit: "Cloud", blurb: "Containerized services and CI pipelines." },
  { name: "PostgreSQL", orbit: "Data", blurb: "Cloud SQL for transactional platform state." },
  { name: "FAISS", orbit: "Data", blurb: "Vector search for low-latency RAG retrieval." },
  { name: "RAG", orbit: "AI", blurb: "Chunking, embeddings, and conversational retrieval." },
  { name: "LangChain", orbit: "AI", blurb: "Agent and retrieval orchestration on top of real APIs." },
  { name: "PyTorch", orbit: "AI", blurb: "CV/NLP models — AMD detection, multimodal pipelines." },
  { name: "MCP", orbit: "AI", blurb: "Tool servers for calendar, filesystem, and APIs." },
  { name: "Optuna", orbit: "AI", blurb: "Hyperparameter search — 15% recall lift on multimodal models." },
  { name: "Unreal", orbit: "AI", blurb: "VR diagnostic environments with live model inference." },
  { name: "n8n", orbit: "Backend", blurb: "Agent orchestration wired to REST and MCP tools." },
  { name: "MuleSoft", orbit: "Security", blurb: "Flex Gateway evaluation for MCP policy enforcement." },
];

const constellation = document.getElementById("constellation");
const coreName = document.getElementById("coreName");
const coreMeta = document.getElementById("coreMeta");
const filters = document.getElementById("orbitFilters");
const orbits = ["All", ...new Set(skills.map((s) => s.orbit))];
let activeOrbit = "All";
let activeSkill = null;

function layoutConstellation() {
  if (!constellation) return;
  constellation.querySelectorAll(".skill-star").forEach((n) => n.remove());
  const w = constellation.clientWidth;
  const h = constellation.clientHeight;
  const cx = w / 2;
  const cy = h / 2;
  const rx = Math.min(w, h) * 0.38;
  const ry = Math.min(w, h) * 0.34;
  skills.forEach((skill, i) => {
    const angle = (i / skills.length) * Math.PI * 2 - Math.PI / 2;
    const jitter = i % 2 === 0 ? 1 : 0.78;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "skill-star";
    btn.textContent = skill.name;
    btn.style.left = cx + Math.cos(angle) * rx * jitter + "px";
    btn.style.top = cy + Math.sin(angle) * ry * jitter + "px";
    btn.dataset.orbit = skill.orbit;
    btn.addEventListener("click", () => selectSkill(skill, btn));
    btn.addEventListener("mouseenter", () => {
      if (finePointer) selectSkill(skill, btn, true);
    });
    constellation.appendChild(btn);
  });
  applyOrbit();
}

function selectSkill(skill, btn, hover = false) {
  activeSkill = skill;
  coreName.textContent = skill.name;
  coreMeta.textContent = skill.blurb;
  constellation.querySelectorAll(".skill-star").forEach((n) => n.classList.remove("active"));
  if (btn) btn.classList.add("active");
  if (!hover) applyOrbit();
}

function applyOrbit() {
  constellation.querySelectorAll(".skill-star").forEach((n) => {
    const show = activeOrbit === "All" || n.dataset.orbit === activeOrbit;
    n.classList.toggle("dimmed", !show);
  });
}

if (filters) {
  orbits.forEach((orbit) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = orbit;
    b.classList.toggle("active", orbit === "All");
    b.addEventListener("click", () => {
      activeOrbit = orbit;
      filters.querySelectorAll("button").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      applyOrbit();
    });
    filters.appendChild(b);
  });
  layoutConstellation();
  window.addEventListener("resize", () => {
    clearTimeout(window.__constT);
    window.__constT = setTimeout(layoutConstellation, 120);
  });
}

/* ── Command palette ── */
const palette = document.getElementById("palette");
const paletteInput = document.getElementById("paletteInput");
const paletteList = document.getElementById("paletteList");
const paletteHint = document.getElementById("paletteHint");
const commands = [
  { label: "About", hint: "section", href: "#about" },
  { label: "Platform stack", hint: "section", href: "#system" },
  { label: "Experience", hint: "section", href: "#experience" },
  { label: "Projects", hint: "section", href: "#projects" },
  { label: "Skills", hint: "section", href: "#skills" },
  { label: "Certifications", hint: "section", href: "#certs" },
  { label: "Awards", hint: "section", href: "#awards" },
  { label: "Contact", hint: "section", href: "#contact" },
  { label: "Download resume", hint: "file", href: "Mohamed_Konsowa_Resume.pdf" },
  { label: "GitHub", hint: "link", href: "https://github.com/MohamedAKonsowa" },
  { label: "LinkedIn", hint: "link", href: "https://www.linkedin.com/in/mohamed-konsowa-947709261" },
  ...skills.map((s) => ({ label: s.name, hint: s.orbit, href: "#skills", skill: s })),
];
let paletteIndex = 0;
let paletteItems = commands;

function renderPalette(items) {
  paletteItems = items;
  paletteIndex = 0;
  paletteList.innerHTML = items.slice(0, 10).map((c, i) =>
    `<li><button type="button" data-i="${i}" aria-selected="${i === 0}">
      ${c.label}<span class="hint">${c.hint}</span>
    </button></li>`
  ).join("") || `<li><button type="button" disabled>No matches</button></li>`;
}
function openPalette() {
  palette.hidden = false;
  paletteInput.value = "";
  renderPalette(commands);
  paletteInput.focus();
}
function closePalette() {
  palette.hidden = true;
}
function runPalette(item) {
  closePalette();
  if (!item) return;
  if (item.skill) {
    document.querySelector("#skills").scrollIntoView({ behavior: "smooth" });
    const btn = [...document.querySelectorAll(".skill-star")].find((n) => n.textContent === item.skill.name);
    if (btn) selectSkill(item.skill, btn);
    return;
  }
  if (item.href.startsWith("http") || item.href.endsWith(".pdf")) {
    window.open(item.href, item.href.endsWith(".pdf") ? "_self" : "_blank");
    return;
  }
  document.querySelector(item.href)?.scrollIntoView({ behavior: "smooth" });
}

window.addEventListener("keydown", (e) => {
  const meta = e.metaKey || e.ctrlKey;
  if ((meta && e.key.toLowerCase() === "k") || (e.key === "/" && document.activeElement.tagName !== "INPUT")) {
    e.preventDefault();
    palette.hidden ? openPalette() : closePalette();
  } else if (e.key === "Escape") closePalette();
  else if (!palette.hidden && e.key === "ArrowDown") {
    e.preventDefault();
    paletteIndex = Math.min(paletteIndex + 1, Math.min(9, paletteItems.length - 1));
    highlightPalette();
  } else if (!palette.hidden && e.key === "ArrowUp") {
    e.preventDefault();
    paletteIndex = Math.max(paletteIndex - 1, 0);
    highlightPalette();
  } else if (!palette.hidden && e.key === "Enter") {
    e.preventDefault();
    runPalette(paletteItems[paletteIndex]);
  }
});
function highlightPalette() {
  paletteList.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-selected", String(i === paletteIndex)));
}
paletteInput.addEventListener("input", () => {
  const q = paletteInput.value.toLowerCase().trim();
  renderPalette(commands.filter((c) => (c.label + c.hint).toLowerCase().includes(q)));
});
paletteList.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn || btn.disabled) return;
  runPalette(paletteItems[Number(btn.dataset.i)]);
});
palette.addEventListener("click", (e) => { if (e.target === palette) closePalette(); });
if (paletteHint) paletteHint.addEventListener("click", openPalette);

/* ── Copy email ── */
const toast = document.getElementById("toast");
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1800);
}
document.getElementById("copyEmail").addEventListener("click", async () => {
  const value = document.getElementById("copyEmail").dataset.copy;
  try {
    await navigator.clipboard.writeText(value);
    showToast("Email copied");
  } catch {
    window.location.href = `mailto:${value}`;
  }
});
