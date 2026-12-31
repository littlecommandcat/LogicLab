import { playClick, playWinSound } from "./sound";

export type Bit = 0 | 1;
export type Signal = Bit | null;
export type Gate = "BUF" | "NOT" | "AND" | "OR" | "XOR" | "NAND" | "NOR";
export type Slots<K extends string> = Record<K, Gate | null>;
export type WireColor = "" | "wire-a" | "wire-b" | "wire-cin" | "wire-mid" | "wire-fb-q" | "wire-fb-qb";

export const SINGLE_CYCLE_PREFER_BUF: readonly Gate[] = ["BUF", "NOT"];
export const DUAL_L345_AND_FIRST: readonly Gate[] = ["AND", "OR"];
export const DUAL_L345_OR_FIRST: readonly Gate[] = ["OR", "AND"];
export const DUAL_FULL_NOT_XOR: readonly Gate[] = ["AND", "OR", "NAND", "NOR", "XOR"];
export const DUAL_FULL_NOT_AND: readonly Gate[] = ["XOR", "OR", "NAND", "NOR", "AND"];
export const DUAL_FULL_NOT_OR: readonly Gate[] = ["AND", "NAND", "NOR", "XOR", "OR"];
export const DUAL_FULL_NOT_NOR: readonly Gate[] = ["AND", "OR", "NAND", "XOR", "NOR"];

export const PAIRS: readonly [Bit, Bit][] = [[0, 0], [0, 1], [1, 0], [1, 1]];

export const flip = (b: Bit): Bit => (b ? 0 : 1);
export const toBit = (v: boolean | number): Bit => (v ? 1 : 0);

export function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} not found`);
  return el;
}

export function evalGate(gate: Gate | null, inputs: Signal[]): Signal {
  if (!gate || inputs.some((v) => v === null)) return null;
  const bits = inputs as Bit[];
  switch (gate) {
    case "BUF":
      return bits[0];
    case "NOT":
      return flip(bits[0]);
    case "AND":
      return toBit(bits.every((v) => v === 1));
    case "OR":
      return toBit(bits.some((v) => v === 1));
    case "XOR":
      return toBit(bits.reduce<number>((acc, v) => acc ^ v, 0));
    case "NAND":
      return toBit(!bits.every((v) => v === 1));
    case "NOR":
      return toBit(!bits.some((v) => v === 1));
  }
}
export const evalDual = (g: Gate | null, a: Signal, b: Signal): Signal => evalGate(g, [a, b]);
export const evalSingle = (g: Gate | null, x: Signal): Signal => evalGate(g, [x]);

interface GateGeom {
  d: string;
  pinX: number;
  outX: number;
  extra: string;
  label: string;
}

function gateShapeGeom(gate: Gate, cx: number, cy: number): GateGeom {
  const bubble = (x: number) => `<circle class="gate-main" cx="${x}" cy="${cy}" r="7" />`;
  const orBody = (l: number) =>
    `M ${l} ${cy - 24} C ${l + 26} ${cy - 22}, ${l + 38} ${cy - 12}, ${l + 40} ${cy} C ${l + 38} ${cy + 12}, ${l + 26} ${cy + 22}, ${l} ${cy + 24} C ${l + 12} ${cy + 14}, ${l + 12} ${cy - 14}, ${l} ${cy - 24} Z`;
  switch (gate) {
    case "BUF":
      return { d: `M ${cx - 24} ${cy - 24} L ${cx + 24} ${cy} L ${cx - 24} ${cy + 24} Z`, pinX: cx - 24, outX: cx + 24, extra: "", label: "直通" };
    case "NOT":
      return { d: `M ${cx - 26} ${cy - 24} L ${cx + 20} ${cy} L ${cx - 26} ${cy + 24} Z`, pinX: cx - 26, outX: cx + 34, extra: bubble(cx + 27), label: "NOT" };
    case "AND":
      return { d: `M ${cx - 26} ${cy - 24} L ${cx + 2} ${cy - 24} A 24 24 0 0 1 ${cx + 2} ${cy + 24} L ${cx - 26} ${cy + 24} Z`, pinX: cx - 26, outX: cx + 26, extra: "", label: "AND" };
    case "NAND":
      return { d: `M ${cx - 32} ${cy - 24} L ${cx - 4} ${cy - 24} A 24 24 0 0 1 ${cx - 4} ${cy + 24} L ${cx - 32} ${cy + 24} Z`, pinX: cx - 32, outX: cx + 34, extra: bubble(cx + 27), label: "NAND" };
    case "OR":
      return { d: orBody(cx - 10), pinX: cx - 7, outX: cx + 30, extra: "", label: "OR" };
    case "NOR":
      return { d: orBody(cx - 16), pinX: cx - 13, outX: cx + 38, extra: bubble(cx + 31), label: "NOR" };
    case "XOR":
      return {
        d: orBody(cx - 10),
        pinX: cx - 7,
        outX: cx + 30,
        extra: `<path class="gate-extra" d="M ${cx - 18} ${cy - 24} C ${cx - 6} ${cy - 14}, ${cx - 6} ${cy + 14}, ${cx - 18} ${cy + 24}" />`,
        label: "XOR",
      };
  }
}

const wireClass = (color: WireColor | undefined, val: Signal) => ["wire", color, val === 1 ? "on" : ""].filter(Boolean).join(" ");

export function renderSlotShape(
  shapeId: string,
  gate: Gate | null,
  outVal: Signal,
  inputVals: Signal[],
  hitW: number,
  offsets: number[],
  inColors: WireColor[] = [],
  outColor: WireColor = "",
): void {
  const el = $(shapeId);
  const cx = hitW / 2;
  const cy = 43;
  el.classList.toggle("on", gate !== null && outVal === 1);

  if (!gate) {
    const ins = offsets
      .map((off, i) => {
        const y = cy + off;
        return `<path class="${wireClass(inColors[i], inputVals[i])}" d="M 0 ${y} L 7 ${y}" /><circle class="socket${inputVals[i] === 1 ? " on" : ""}" cx="7" cy="${y}" r="4.5" />`;
      })
      .join("");
    el.innerHTML =
      `<rect x="7" y="17" width="${hitW - 14}" height="68" rx="10" class="slot-box" />` +
      ins +
      `<path class="${wireClass(outColor, null)}" d="M ${hitW - 7} ${cy} L ${hitW} ${cy}" /><circle class="socket" cx="${hitW - 7}" cy="${cy}" r="4.5" />` +
      `<text x="${cx}" y="63" class="slot-qmark">?</text>`;
    return;
  }

  const g = gateShapeGeom(gate, cx, cy);
  const stubs = offsets
    .map((off, i) => {
      const cls = wireClass(inColors[i], inputVals[i]);
      const y = cy + off;
      return `<path class="${cls}" d="M 0 ${y} L ${g.pinX} ${y}" />`;
    })
    .join("");
  el.innerHTML =
    stubs +
    `<path class="${wireClass(outColor, outVal)}" d="M ${g.outX} ${cy} L ${hitW} ${cy}" />` +
    `<path class="gate-main" d="${g.d}" />` +
    g.extra +
    `<text x="${cx}" y="83" class="gate-name">${g.label}</text>`;
}

export function setOn(id: string, isOn: boolean | number): void {
  document.getElementById(id)?.classList.toggle("on", Boolean(isOn));
}

export function setAllOn(ids: string[], isOn: boolean | number): void {
  ids.forEach((id) => setOn(id, isOn));
}

export function updateLeverUI(btnId: string, textId: string, state: Bit): void {
  const btn = $(btnId);
  btn.classList.toggle("on", Boolean(state));
  btn.setAttribute("aria-pressed", String(Boolean(state)));
  $(textId).textContent = String(state);
}

export function onLever(id: string, toggle: () => Bit, freqOn: number, freqOff: number): void {
  $(id).addEventListener("click", () => {
    playClick(toggle() ? freqOn : freqOff);
  });
}

export function cycleSlot<K extends string>(slots: Slots<K>, key: K, options: readonly Gate[]): void {
  const current = slots[key];
  const idx = current === null ? -1 : options.indexOf(current);
  slots[key] = options[(idx + 1) % options.length];
  playClick(620, 0.05, "triangle");
}

export function onSlot<K extends string>(id: string, slots: Slots<K>, key: K, options: readonly Gate[], render: () => void): void {
  $(id).addEventListener("click", () => {
    cycleSlot(slots, key, options);
    render();
  });
}

export function syncWinBanner(bannerId: string, allCorrect: boolean, wasWon: boolean): boolean {
  const banner = $(bannerId);
  banner.classList.toggle("hidden", !allCorrect);
  if (allCorrect && !wasWon) {
    playWinSound();
    banner.style.animation = "none";
    void banner.offsetWidth;
    banner.style.animation = "";
  }
  return allCorrect;
}

export function bindControls(prefix: string, handlers: { reset: () => void; solve: () => void; render: () => void }): void {
  const hintBox = $(`${prefix}HintBox`);
  const solveBox = $(`${prefix}SolveBox`);
  $(`${prefix}HintBtn`).addEventListener("click", () => {
    playClick(560, 0.05, "triangle");
    hintBox.classList.toggle("hidden");
  });
  $(`${prefix}ResetBtn`).addEventListener("click", () => {
    handlers.reset();
    hintBox.classList.add("hidden");
    solveBox.classList.add("hidden");
    playClick(240, 0.08, "sawtooth");
    handlers.render();
  });
  $(`${prefix}SolveBtn`).addEventListener("click", () => {
    handlers.solve();
    solveBox.classList.remove("hidden");
    handlers.render();
  });
}

export const show = (v: Signal): string => (v === null ? "-" : String(v));
export const mark = (ok: boolean): string =>
  ok ? `<span class="status-cell text-emerald-400 font-sans text-sm font-bold">通過</span>` : `<span class="status-cell text-rose-400 font-sans text-sm font-bold">未過</span>`;
export const yoursCls = (v: Signal): string => (v === null ? "text-zinc-500" : "text-sky-300");
