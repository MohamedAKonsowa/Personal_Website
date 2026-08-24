/* Site behavior: navigation, terminal, palette, copy, download feedback */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (window.lucide) lucide.createIcons();

const navbar = document.getElementById("navbar");
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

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
    const target = document.querySelector(anchor.getAttribute("href"));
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

const terminalBody = document.getElementById("terminalBody");
const lines = [
  { html: '<span class="prompt">$</span> whoami' },
  { html: "mohamed.konsowa" },
  { html: '<span class="prompt">$</span> role --focus' },
  { html: "backend, cloud, ai systems" },
  { html: '<span class="prompt">$</span> status' },
  { html: '<span class="ok">AVAILABLE</span>  full-time SDE  aug 2026' },
  { html: '<span class="prompt">$</span> stack --core' },
  { html: "python  fastapi  gcp  terraform  mcp  rag  pytorch" },
];

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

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
      await wait(120);
    } else {
      for (let i = 0; i < raw.length; i++) {
        wrap.textContent = raw.slice(0, i + 1);
        await wait(12);
      }
    }
    await wait(160);
  }
  const caret = document.createElement("span");
  caret.className = "caret";
  terminalBody.appendChild(caret);
}
typeTerminal();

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

const skills = [
  { name: "C++", orbit: "Languages" },
  { name: "Python", orbit: "Languages" },
  { name: "FastAPI", orbit: "Backend" },
  { name: "GCP", orbit: "Cloud" },
  { name: "Terraform", orbit: "Cloud" },
  { name: "PostgreSQL", orbit: "Data" },
  { name: "RAG", orbit: "AI" },
  { name: "MCP", orbit: "AI" },
  { name: "PyTorch", orbit: "AI" },
];

const palette = document.getElementById("palette");
const paletteInput = document.getElementById("paletteInput");
const paletteList = document.getElementById("paletteList");
const commands = [
  { label: "About", hint: "section", href: "#about" },
  { label: "Platform", hint: "section", href: "#system" },
  { label: "Experience", hint: "section", href: "#experience" },
  { label: "Projects", hint: "section", href: "#projects" },
  { label: "Skills", hint: "section", href: "#skills" },
  { label: "Certifications", hint: "section", href: "#certs" },
  { label: "Awards", hint: "section", href: "#awards" },
  { label: "Contact", hint: "section", href: "#contact" },
  { label: "Download resume", hint: "file", href: "Mohamed_Konsowa_Resume.pdf" },
  { label: "GitHub", hint: "link", href: "https://github.com/MohamedAKonsowa" },
  { label: "LinkedIn", hint: "link", href: "https://www.linkedin.com/in/mohamed-konsowa-947709261" },
  ...skills.map((s) => ({ label: s.name, hint: s.orbit, href: "#skills" })),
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
  if (item.href.startsWith("http") || item.href.endsWith(".pdf")) {
    window.open(item.href, item.href.endsWith(".pdf") ? "_self" : "_blank");
    return;
  }
  document.querySelector(item.href)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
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

const toast = document.getElementById("toast");
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1800);
}
document.getElementById("copyEmail").addEventListener("click", async () => {
  const btn = document.getElementById("copyEmail");
  btn.setAttribute("aria-busy", "true");
  try {
    await navigator.clipboard.writeText(btn.dataset.copy);
    showToast("Email copied");
  } catch {
    window.location.href = `mailto:${btn.dataset.copy}`;
  } finally {
    btn.removeAttribute("aria-busy");
  }
});

document.querySelectorAll("a.js-download").forEach((a) => {
  a.addEventListener("click", () => {
    a.classList.add("is-loading");
    showToast("Downloading resume");
    setTimeout(() => a.classList.remove("is-loading"), 1200);
  });
});
