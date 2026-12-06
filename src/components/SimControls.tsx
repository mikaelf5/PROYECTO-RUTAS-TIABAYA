import { SPEEDS, useSim } from '../sim/store';
import { fmtClock } from '../utils/format';
import { Icon } from './ui';

/** Controles del reloj simulado. `variant="bar"` para la cabecera, `"full"` para el centro de control. */
export default function SimControls({ variant = 'bar' }: { variant?: 'bar' | 'full' }) {
  const s = useSim(200);
  const label = s.running ? 'Pausar' : s.started ? 'Reanudar' : 'Iniciar simulación';
  const bar = variant === 'bar';
  const btn = bar ? 'btn btn-sm btn-header' : 'btn btn-outline-light';
  return (
    <div className={`simctl simctl--${variant}`}>
      <div className="simctl__clock" title="Reloj simulado (independiente del reloj del dispositivo)">
        <Icon name="clock" size={bar ? 15 : 18} className="d-none d-sm-inline" />
        <span className="font-monospace simctl__time">{fmtClock(s.engine.time)}</span>
        <span className={`badge rounded-pill simctl__state ${s.running ? 'is-on' : ''}`}>
          <span className={bar ? 'd-none d-xl-inline' : ''}>{s.running ? `En curso · ${s.speed}x` : s.started ? 'En pausa' : 'Detenida'}</span>
          {bar && <span className="d-xl-none">{s.running ? `${s.speed}x` : s.started ? 'Pausa' : 'Detenida'}</span>}
        </span>
      </div>
      <div className="simctl__buttons">
        <button className={`btn ${bar ? 'btn-sm' : ''} ${s.running ? (bar ? 'btn-header' : 'btn-outline-light') : 'btn-info'}`} onClick={s.toggle} aria-label={label} title={label}>
          <Icon name={s.running ? 'pause' : 'play'} size={16} />
          <span className={bar ? 'd-none d-xl-inline ms-1' : 'ms-1'}>{label}</span>
        </button>
        <div className={`btn-group ${bar ? 'btn-group-sm d-none d-md-inline-flex' : ''}`} role="group" aria-label="Velocidad de simulación">
          {SPEEDS.map((v) => (
            <button key={v} className={`btn ${s.speed === v ? 'btn-info' : bar ? 'btn-header' : 'btn-outline-light'}`} onClick={() => s.setSpeed(v)} aria-pressed={s.speed === v}>
              {v}x
            </button>
          ))}
        </div>
        {bar && (
          <select className="form-select form-select-sm simctl__speed d-md-none" value={s.speed} onChange={(e) => s.setSpeed(Number(e.target.value))} aria-label="Velocidad de simulación">
            {SPEEDS.map((v) => (
              <option key={v} value={v}>
                {v}x
              </option>
            ))}
          </select>
        )}
        {!bar && (
          <div className="btn-group" role="group" aria-label="Adelantar reloj">
            <button className={btn} onClick={() => s.advance(60)}>
              <Icon name="forward" size={15} /> +1 min
            </button>
            <button className={btn} onClick={() => s.advance(300)}>
              +5 min
            </button>
            <button className={btn} onClick={() => s.advance(900)}>
              +15 min
            </button>
          </div>
        )}
        <button
          className={`${btn} d-inline-flex align-items-center`}
          onClick={() => {
            if (bar || confirm('¿Reiniciar la simulación a las 07:00 y borrar los eventos registrados? La programación configurada se conserva.')) s.reset();
          }}
          title="Reiniciar a las 07:00"
          aria-label="Reiniciar a las 07:00"
        >
          <Icon name="reset" size={16} />
          <span className={bar ? 'd-none d-xxl-inline ms-1' : 'ms-1'}>Reiniciar</span>
        </button>
      </div>
    </div>
  );
}
