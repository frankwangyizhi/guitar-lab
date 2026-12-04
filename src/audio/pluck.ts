/**
 * 拨弦合成：扩展 Karplus-Strong 算法，在 JS 里直接算出一段音频。
 *
 * 一根弦 = 一条延迟线 + 环里的两个滤波器：
 * - 损耗滤波器（单极点低通）：每绕一圈，低频少衰减、高频多衰减，所以声音越弹越圆。
 *   系数按「基频 t60 秒衰减 60 dB、2 kHz 处 t60High 秒衰减 60 dB」反算，
 *   所以不管音高高低，余音长度都由 t60 决定。
 * - 全通滤波器：补上延迟线整数长度之外的小数部分，让音准精确。
 *
 * 激励（拨弦那一下）是带种子的噪声，经过低通（不刺耳）和拨弦位置梳状滤波。
 */

export type PluckOptions = {
  sampleRate: number;
  /** 基频衰减 60 dB 所需秒数 */
  t60?: number;
  /** 2 kHz 附近衰减 60 dB 所需秒数，越小声音越闷 */
  t60High?: number;
  /** 拨弦位置占弦长的比例，越小越靠近琴桥、越亮 */
  pickPosition?: number;
  /** 拨弦那一下的亮度，0–1 */
  brightness?: number;
  /** 输出时长（秒） */
  duration?: number;
  /** 噪声种子，同一个种子得到同样的声音 */
  seed?: number;
};

const HIGH_REF_HZ = 2000;
const FADE_OUT_SEC = 0.05;

export function renderPluck(freq: number, opts: PluckOptions): Float32Array {
  const sr = opts.sampleRate;
  const t60 = opts.t60 ?? 3;
  const t60High = Math.min(opts.t60High ?? 0.8, t60);
  const pickPosition = opts.pickPosition ?? 0.2;
  const brightness = opts.brightness ?? 0.35;
  const duration = opts.duration ?? Math.min(t60, 3);

  // ---- 损耗滤波器 H(z) = g(1-a) / (1 - a z^-1) ----
  const w0 = (2 * Math.PI * freq) / sr;
  const w1 = (2 * Math.PI * Math.max(HIGH_REF_HZ, freq * 2)) / sr;
  const gain0 = 10 ** (-3 / (t60 * freq)); // 每绕一圈基频的增益
  const gain1 = 10 ** (-3 / (t60High * freq)); // 每绕一圈高频的增益
  const a = onePoleCoefficient(gain1 / gain0, w1);
  const mag0 = (1 - a) / Math.sqrt(1 - 2 * a * Math.cos(w0) + a * a);
  const g = Math.min(gain0 / mag0, 0.99999);
  const lossDelay = Math.atan2(a * Math.sin(w0), 1 - a * Math.cos(w0)) / w0;

  // ---- 延迟线整数部分 + 全通补小数部分 ----
  const total = sr / freq - lossDelay;
  const n = Math.floor(total - 0.618);
  const c = allpassCoefficient(total - n, w0);

  // ---- 激励：把弦拉成三角形（顶点在拨弦位置）+ 一点低通噪声 ----
  // 三角形的第 k 次泛音幅度 ∝ sin(kπβ)/k²，基频永远最强，音高听得清楚
  const apex = Math.min(n - 1, Math.max(1, Math.round(pickPosition * n)));
  const plucked = new Float32Array(n);
  for (let i = 0; i < n; i++) plucked[i] = i < apex ? i / apex : (n - i) / (n - apex);
  const rand = mulberry32(opts.seed ?? 1);
  const noise = new Float32Array(n);
  for (let i = 0; i < n; i++) noise[i] = rand() * 2 - 1;
  // 噪声低通的截止频率跟着音高走（按「第几次泛音」算），低音弦才不会一堆高次泛音
  const cutoffHz = Math.min(8000, freq * (2 + 12 * brightness));
  const smooth = 1 - Math.exp((-2 * Math.PI * cutoffHz) / sr);
  for (let pass = 0; pass < 2; pass++) {
    let y = noise[n - 1];
    for (let i = 0; i < n; i++) {
      y += smooth * (noise[i] - y);
      noise[i] = y;
    }
  }
  const noiseMix = 0.25 * brightness;
  for (let i = 0; i < n; i++) plucked[i] += noiseMix * noise[i];
  let mean = 0;
  for (const v of plucked) mean += v / n;
  for (let i = 0; i < n; i++) plucked[i] -= mean;

  // ---- 跑环 ----
  const len = Math.floor(duration * sr);
  const out = new Float32Array(len);
  const line = plucked;
  let idx = 0;
  let lpPrev = 0;
  let apInPrev = 0;
  let apOutPrev = 0;
  for (let i = 0; i < len; i++) {
    const x = line[idx];
    out[i] = x;
    const lp = g * (1 - a) * x + a * lpPrev;
    lpPrev = lp;
    const ap = c * lp + apInPrev - c * apOutPrev;
    apInPrev = lp;
    apOutPrev = ap;
    line[idx] = ap;
    idx = idx + 1 === n ? 0 : idx + 1;
  }

  // ---- 去直流、淡出、归一化 ----
  let xPrev = 0;
  let yPrev = 0;
  for (let i = 0; i < len; i++) {
    const y = out[i] - xPrev + 0.995 * yPrev;
    xPrev = out[i];
    yPrev = y;
    out[i] = y;
  }
  const fadeLen = Math.min(len, Math.floor(FADE_OUT_SEC * sr));
  for (let i = 0; i < fadeLen; i++) out[len - 1 - i] *= i / fadeLen;
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) for (let i = 0; i < len; i++) out[i] /= peak;
  return out;
}

/** 单极点低通 (1-a)/(1 - a z^-1) 在 w 处的幅度等于 r 时的 a（0 ≤ a < 1） */
function onePoleCoefficient(r: number, w: number): number {
  if (r >= 1) return 0;
  const r2 = r * r;
  const cw = Math.cos(w);
  const p = 1 - r2;
  const q = -2 + 2 * r2 * cw;
  const disc = q * q - 4 * p * p;
  if (disc < 0) return 0;
  const root = (-q - Math.sqrt(disc)) / (2 * p);
  return Math.min(Math.max(root, 0), 0.999);
}

/** 一阶全通 (c + z^-1)/(1 + c z^-1) 在 w 处的相位延迟（采样点） */
function allpassPhaseDelay(c: number, w: number): number {
  const num = Math.atan2(-Math.sin(w), c + Math.cos(w));
  const den = Math.atan2(-c * Math.sin(w), 1 + c * Math.cos(w));
  return -(num - den) / w;
}

/** 找全通系数，使它在 w 处恰好延迟 d 个采样点（迭代修正低频近似） */
function allpassCoefficient(d: number, w: number): number {
  let target = d;
  let c = (1 - target) / (1 + target);
  for (let k = 0; k < 4; k++) {
    target += d - allpassPhaseDelay(c, w);
    c = (1 - target) / (1 + target);
  }
  return c;
}

/** 小而快的带种子随机数，返回 [0, 1) */
function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
