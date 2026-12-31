import { $ } from "./circuit";
import { playClick } from "./sound";

const introOverlay = $("introOverlay");
$("startGameBtn").addEventListener("click", () => {
  introOverlay.classList.add("hidden");
  playClick(520, 0.06, "triangle");
});
$("helpBtn").addEventListener("click", () => {
  introOverlay.classList.remove("hidden");
  playClick(460, 0.05, "triangle");
});

const tabButtons = document.querySelectorAll<HTMLElement>(".tab-btn");
tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    playClick(420, 0.05, "triangle");
    tabButtons.forEach((b) => {
      b.classList.toggle("active-tab", b === btn);
      if (b === btn) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    const panel = document.getElementById(`tab-${btn.dataset.tab}`);
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("hidden", p !== panel));
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

document.querySelectorAll<HTMLElement>("[data-next-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelector<HTMLElement>(`.tab-btn[data-tab="${btn.dataset.nextTab}"]`)?.click();
  });
});

document.querySelectorAll<SVGPathElement>(".board svg > path.wire").forEach((wire) => {
  const casing = wire.cloneNode() as SVGPathElement;
  casing.removeAttribute("id");
  casing.setAttribute("class", "wire-casing");
  wire.before(casing);
});

document.querySelectorAll<SVGGElement>(".slot-group").forEach((slot) => {
  slot.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    slot.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
});
