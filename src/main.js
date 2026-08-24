const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
function toggleGrid() {
  overlay.hidden = !overlay.hidden;
  gridBtn.textContent = overlay.hidden ? "Press G for grid" : "Grid on · G to hide";
}
gridBtn.addEventListener("click", toggleGrid);
window.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "g" && !e.metaKey && !e.ctrlKey && document.activeElement.tagName !== "INPUT") {
    e.preventDefault();
    toggleGrid();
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
