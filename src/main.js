const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const typing = () => ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", (e) => {
    const target = document.querySelector(anchor.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });
});

const gridBtn = document.getElementById("gridBtn");
const gridOverlay = document.getElementById("gridOverlay");

function keysLabel() {
  const grid = gridOverlay && !gridOverlay.hidden;
  const ink = document.documentElement.classList.contains("ink");
  const parts = [];
  parts.push(grid ? "Grid on" : "G grid");
  parts.push(ink ? "Ink on" : "I ink");
  parts.push("P print");
  gridBtn.textContent = parts.join(" · ");
}

function toggleGrid() {
  gridOverlay.hidden = !gridOverlay.hidden;
  keysLabel();
}

function toggleInk() {
  document.documentElement.classList.toggle("ink");
  keysLabel();
}

gridBtn.addEventListener("click", toggleGrid);

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || typing()) return;
  const key = e.key.toLowerCase();
  if (key === "g") {
    e.preventDefault();
    toggleGrid();
  }
  if (key === "i") {
    e.preventDefault();
    toggleInk();
  }
  if (key === "p") {
    e.preventDefault();
    window.print();
  }
});

const topo = document.getElementById("topo");
const topoTip = document.getElementById("topoTip");
if (topo) {
  topo.querySelectorAll("button").forEach((node) => {
    const activate = () => {
      topo.querySelectorAll("button").forEach((n) => n.classList.remove("active"));
      node.classList.add("active");
      topoTip.textContent = node.dataset.tip;
    };
    node.addEventListener("mouseenter", activate);
    node.addEventListener("focus", activate);
    node.addEventListener("click", activate);
  });
}

const toast = document.getElementById("toast");
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1600);
}

async function copyText(value, ok) {
  try {
    await navigator.clipboard.writeText(value);
    showToast(ok);
  } catch {
    showToast("Copy failed");
  }
}

const email = document.getElementById("copyEmail");
email.addEventListener("click", async (e) => {
  e.preventDefault();
  try {
    await navigator.clipboard.writeText(email.dataset.copy);
    showToast("Email copied");
  } catch {
    window.location.href = `mailto:${email.dataset.copy}`;
  }
});

document.querySelectorAll("a.js-download").forEach((a) => {
  a.addEventListener("click", () => showToast("Downloading resume"));
});

document.querySelectorAll(".wire-copy").forEach((btn) => {
  btn.addEventListener("click", () => copyText(btn.dataset.copy, "Coordinates copied"));
});

const stamp = document.getElementById("stamp");
if (stamp) {
  stamp.addEventListener("click", () => copyText("Available full-time August 2026", "Stamped · Aug ’26"));
}

function clock(tz) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: tz,
  }).format(new Date());
}

function hourIn(tz) {
  return Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: tz }).format(new Date())
  );
}

function dayIn(tz) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

function editionName(hour) {
  if (hour >= 5 && hour < 12) return "Morning edition";
  if (hour < 18) return "Afternoon edition";
  if (hour < 22) return "Late city";
  return "Night desk";
}

function tickWire() {
  const lou = document.getElementById("clockLou");
  const alx = document.getElementById("clockAlx");
  const copy = document.getElementById("copyPrinted");
  const edition = document.getElementById("edition");
  const deskNote = document.getElementById("deskNote");
  if (lou) lou.textContent = `SDF ${clock("America/Kentucky/Louisville")}`;
  if (alx) alx.textContent = `ALY ${clock("Africa/Cairo")}`;
  if (copy) {
    copy.textContent = `This copy ${new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date())}`;
  }
  if (edition) edition.textContent = editionName(hourIn("America/Kentucky/Louisville"));
  if (deskNote) {
    const notes = [];
    if (dayIn("Africa/Cairo") !== dayIn("America/Kentucky/Louisville")) notes.push("ALY already tomorrow");
    const extra = deskNote.dataset.visit;
    if (extra) notes.push(extra);
    deskNote.textContent = notes.join(" · ");
  }
}
tickWire();
setInterval(tickWire, 30000);

try {
  const key = "mk-desk-copy";
  const n = Number(localStorage.getItem(key) || "0") + 1;
  localStorage.setItem(key, String(n));
  const deskNote = document.getElementById("deskNote");
  if (deskNote && n > 1) {
    deskNote.dataset.visit = n === 2 ? "Second edition, this desk" : `Copy ${n}, this desk`;
    tickWire();
  }
} catch (_) {
  /* private mode */
}

const folio = document.getElementById("folioPage");
const desks = [
  { id: "issue", page: "00" },
  { id: "log", page: "01" },
  { id: "index", page: "02" },
  { id: "builds", page: "03" },
  { id: "kit", page: "04" },
  { id: "notes", page: "05" },
  { id: "colophon", page: "06" },
];
let currentDesk = 0;
const seen = new Map(desks.map((d) => [d.id, 0]));
if (folio && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        seen.set(entry.target.id, entry.intersectionRatio);
      });
      let best = 0;
      let ratio = -1;
      desks.forEach((d, i) => {
        const r = seen.get(d.id) || 0;
        if (r > ratio) {
          ratio = r;
          best = i;
        }
      });
      currentDesk = best;
      folio.innerHTML = `<b>${desks[best].page}</b> / 06`;
    },
    { threshold: [0.15, 0.35, 0.55, 0.75] }
  );
  desks.forEach((d) => {
    const el = document.getElementById(d.id);
    if (el) io.observe(el);
  });
  folio.addEventListener("click", () => {
    const next = desks[(currentDesk + 1) % desks.length];
    const el = document.getElementById(next.id);
    if (el) el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  });
}
