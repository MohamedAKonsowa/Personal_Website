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

const overlay = document.getElementById("gridOverlay");
const gridBtn = document.getElementById("gridBtn");
function gridLabel() {
  gridBtn.textContent = overlay.hidden ? "G grid · P print" : "Grid on · G hide · P print";
}
function toggleGrid() {
  overlay.hidden = !overlay.hidden;
  gridLabel();
}
gridBtn.addEventListener("click", toggleGrid);

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || typing()) return;
  const key = e.key.toLowerCase();
  if (key === "g") {
    e.preventDefault();
    toggleGrid();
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

function clock(tz) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: tz,
  }).format(new Date());
}

function tickWire() {
  const lou = document.getElementById("clockLou");
  const alx = document.getElementById("clockAlx");
  const copy = document.getElementById("copyPrinted");
  if (lou) lou.textContent = `SDF ${clock("America/Kentucky/Louisville")}`;
  if (alx) alx.textContent = `ALY ${clock("Africa/Cairo")}`;
  if (copy) {
    copy.textContent = `This copy ${new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date())}`;
  }
}
tickWire();
setInterval(tickWire, 30000);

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
const seen = new Map(desks.map((d) => [d.id, 0]));
if (folio && "IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        seen.set(entry.target.id, entry.intersectionRatio);
      });
      let best = desks[0];
      let ratio = -1;
      desks.forEach((d) => {
        const r = seen.get(d.id) || 0;
        if (r > ratio) {
          ratio = r;
          best = d;
        }
      });
      folio.innerHTML = `<b>${best.page}</b> / 06`;
    },
    { threshold: [0.15, 0.35, 0.55, 0.75] }
  );
  desks.forEach((d) => {
    const el = document.getElementById(d.id);
    if (el) io.observe(el);
  });
}
