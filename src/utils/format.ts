const pad = (n: number) => String(Math.floor(n)).padStart(2, '0');

export function fmtClock(sec: number, withSeconds = true) {
  const s = ((Math.floor(sec) % 86400) + 86400) % 86400;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return withSeconds ? `${pad(h)}:${pad(m)}:${pad(s % 60)}` : `${pad(h)}:${pad(m)}`;
}

export const fmtHM = (sec: number) => fmtClock(sec, false);

export function fmtMinSec(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${pad(s / 60)}:${pad(s % 60)}`;
}

/** ETA legible: «Llegando», «3 min», «1 h 05 min». */
export function fmtEta(sec: number) {
  if (!Number.isFinite(sec)) return '—';
  if (sec < 45) return 'Llegando';
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${pad(m % 60)} min`;
}

export function fmtDelay(sec: number) {
  if (!Number.isFinite(sec)) return '—';
  // truncado: «+3 min» solo a partir de 180 s, coherente con el umbral de «Retrasado»
  const m = Math.trunc(sec / 60);
  if (Math.abs(sec) < 60) return 'A tiempo';
  return m > 0 ? `+${m} min` : `${m} min`;
}

export function delayClass(sec: number) {
  if (sec > 180) return 'is-late';
  if (sec < -120) return 'is-early';
  return 'is-ok';
}

export const fmtKm = (m: number) => `${(m / 1000).toLocaleString('es-PE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km`;

export const fmtMin = (sec: number) => `${Math.round(sec / 60)} min`;

export function simDateLabel() {
  const t = new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export const parseTime = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return h * 3600 + (m || 0) * 60;
};

export const normalize = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
