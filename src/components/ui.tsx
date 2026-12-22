'use client';

import { Check, ChevronDown, Minus, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { useEffect, useRef, useState } from 'react';

/** Selector con flecha propia; en el celular abre el selector nativo (lo más cómodo con el dedo). */
export function SelectUI(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="select-ui">
      <select {...props} />
      <ChevronDown aria-hidden size={18} />
    </span>
  );
}

/** Lista desplegable con diseño propio (no la nativa): botón compacto y lista blanca con el elegido marcado. */
export function Desplegable({ valor, onChange, opciones, titulo, compacto = false }: { valor: string; onChange: (v: string) => void; opciones: { id: string; label: string }[]; titulo: string; compacto?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent | TouchEvent) => { if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('mousedown', fuera);
    document.addEventListener('touchstart', fuera);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('touchstart', fuera); document.removeEventListener('keydown', tecla); };
  }, [abierto]);
  const actual = opciones.find((o) => o.id === valor);
  return (
    <div className={`desplegable${compacto ? ' compacto' : ''}${abierto ? ' abierto' : ''}${actual ? ' con-valor' : ''}`} ref={caja}>
      <button type="button" className="desplegable-boton" aria-haspopup="listbox" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        <span>{actual ? actual.label : titulo}</span>
        <ChevronDown size={16} aria-hidden />
      </button>
      {abierto ? (
        <ul className="desplegable-lista" role="listbox" aria-label={titulo}>
          {[{ id: '', label: `${titulo}: todas` }, ...opciones].map((o) => (
            <li key={o.id || 'todas'}>
              <button type="button" role="option" aria-selected={o.id === valor} className={o.id === valor ? 'elegida' : ''} onClick={() => { onChange(o.id); setAbierto(false); }}>
                <span>{o.label}</span>
                {o.id === valor ? <Check size={16} aria-hidden /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Campo con un ícono a la izquierda. */
export function InputUI({ icono, ...props }: InputHTMLAttributes<HTMLInputElement> & { icono?: ReactNode }) {
  return (
    <span className={`input-ui${icono ? ' con-icono' : ''}`}>
      {icono}
      <input {...props} />
    </span>
  );
}

/** Buscador: lupa a la izquierda y "x" para borrar cuando hay texto. */
export function BuscadorUI({ defaultValue, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <span className="input-ui con-icono buscador-ui">
      <Search aria-hidden size={18} />
      <input ref={ref} type="search" defaultValue={defaultValue} {...props} />
      <button type="button" className="limpiar" aria-label="Borrar búsqueda" onClick={() => { if (ref.current) { ref.current.value = ''; ref.current.focus(); } }}>
        <X size={16} aria-hidden />
      </button>
    </span>
  );
}

/** Cantidad con botones − y +. */
export function Cantidad({ valor, min = 1, max = 99, onChange, etiqueta }: { valor: number; min?: number; max?: number; onChange: (n: number) => void; etiqueta: string }) {
  const poner = (n: number) => onChange(Math.max(min, Math.min(max, n)));
  return (
    <span className="cantidad" role="group" aria-label={etiqueta}>
      <button type="button" onClick={() => poner(valor - 1)} disabled={valor <= min} aria-label="Menos"><Minus size={16} aria-hidden /></button>
      <input type="number" inputMode="numeric" min={min} max={max} value={valor} aria-label={etiqueta} onChange={(e) => poner(Number(e.target.value) || min)} />
      <button type="button" onClick={() => poner(valor + 1)} disabled={valor >= max} aria-label="Más"><Plus size={16} aria-hidden /></button>
    </span>
  );
}

/** Casilla y opción con diseño propio (el input nativo queda oculto pero sigue accesible). */
export function Casilla({ children, tipo = 'checkbox', ...props }: InputHTMLAttributes<HTMLInputElement> & { tipo?: 'checkbox' | 'radio' }) {
  return (
    <label className={`casilla ${tipo}`}>
      <input type={tipo} {...props} />
      <span className="marca-casilla" aria-hidden>{tipo === 'checkbox' ? <Check size={14} strokeWidth={3} /> : null}</span>
      <span>{children}</span>
    </label>
  );
}

/** Título de la lista con el botón "Filtros" a la derecha; el panel de filtros se despliega debajo. */
export function FiltrosPlegables({ titulo, abierto = false, hayFiltros = false, children }: { titulo: string; abierto?: boolean; hayFiltros?: boolean; children: ReactNode }) {
  const [ver, setVer] = useState(abierto);
  return (
    <>
      <div className="titulo-seccion">
        <h2>{titulo}</h2>
        <button type="button" className={`boton-filtros${ver ? ' activo' : ''}`} aria-expanded={ver} onClick={() => setVer(!ver)}>
          <SlidersHorizontal size={16} aria-hidden /> Filtros
          {hayFiltros ? <i className="punto" /> : null}
        </button>
      </div>
      {ver ? <div className="panel-filtros">{children}</div> : null}
    </>
  );
}
