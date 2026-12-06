import { useEffect, useState } from 'react';

/** Selector de modo de color (claro / oscuro / automático), basado en el ejemplo «color-modes» de Bootstrap. */
type Mode = 'light' | 'dark' | 'auto';
const KEY = 'tiabaya-en-ruta:tema';

const prefersDark = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

function stored(): Mode {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'light' || v === 'dark' || v === 'auto') return v;
  } catch {
    /* sin almacenamiento */
  }
  return 'light';
}

function apply(mode: Mode) {
  const theme = mode === 'auto' ? (prefersDark() ? 'dark' : 'light') : mode;
  document.documentElement.setAttribute('data-bs-theme', theme);
}

export function applyStoredTheme() {
  apply(stored());
}

const OPTIONS: { id: Mode; label: string; icon: string }[] = [
  { id: 'light', label: 'Claro', icon: 'bi-sun-fill' },
  { id: 'dark', label: 'Oscuro', icon: 'bi-moon-stars-fill' },
  { id: 'auto', label: 'Automático', icon: 'bi-circle-half' },
];

export default function ThemeToggle({ className = '', inMenu = false }: { className?: string; inMenu?: boolean }) {
  const [mode, setMode] = useState<Mode>(stored);
  useEffect(() => {
    apply(mode);
    try {
      localStorage.setItem(KEY, mode);
    } catch {
      /* sin almacenamiento */
    }
    if (mode !== 'auto') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const f = () => apply('auto');
    mq.addEventListener?.('change', f);
    return () => mq.removeEventListener?.('change', f);
  }, [mode]);
  const current = OPTIONS.find((o) => o.id === mode)!;
  return (
    <div className={`dropdown ${className}`}>
      <button className={`btn btn-sm ${inMenu ? 'btn-outline-secondary' : 'btn-header'} dropdown-toggle d-flex align-items-center gap-2`} type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label={`Tema: ${current.label}`}>
        <i className={`bi ${current.icon}`} aria-hidden="true" />
        {inMenu && <span>{current.label}</span>}
      </button>
      <ul className={`dropdown-menu ${inMenu ? '' : 'dropdown-menu-end'} shadow`}>
        {OPTIONS.map((o) => (
          <li key={o.id}>
            <button type="button" className={`dropdown-item d-flex align-items-center gap-2 ${mode === o.id ? 'active' : ''}`} onClick={() => setMode(o.id)} aria-pressed={mode === o.id}>
              <i className={`bi ${o.icon}`} aria-hidden="true" /> {o.label}
              {mode === o.id && <i className="bi bi-check2 ms-auto" aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
