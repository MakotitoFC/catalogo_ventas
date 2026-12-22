'use client';

import { Check, ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

const DURACION_MS = 5000;

type Aviso = { id: number; mensaje: string; enlace?: { texto: string; href: string } };
type Ctx = { avisar: (mensaje: string, enlace?: Aviso['enlace']) => void };

const Contexto = createContext<Ctx>({ avisar: () => undefined });
export const useAvisos = () => useContext(Contexto);

/** Avisos de éxito arriba de la pantalla: duran como máximo 5 segundos y se pueden cerrar antes. */
export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<Aviso[]>([]);
  const siguiente = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const cerrar = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setLista((l) => l.filter((a) => a.id !== id));
  }, []);

  const avisar = useCallback(
    (mensaje: string, enlace?: Aviso['enlace']) => {
      const id = siguiente.current++;
      // Máximo 3 a la vez: el más viejo se va.
      setLista((l) => [...l.slice(-2), { id, mensaje, enlace }]);
      timers.current.set(id, setTimeout(() => cerrar(id), DURACION_MS));
    },
    [cerrar],
  );

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((x) => clearTimeout(x));
  }, []);

  return (
    <Contexto.Provider value={{ avisar }}>
      {children}
      <div className="avisos" aria-live="polite">
        {lista.map((a) => (
          <div key={a.id} className="aviso" role="status">
            <span className="aviso-icono"><Check size={16} aria-hidden /></span>
            <span className="aviso-texto">{a.mensaje}</span>
            {a.enlace ? (
              <Link href={a.enlace.href} className="aviso-accion" onClick={() => cerrar(a.id)}>
                {a.enlace.texto} <ChevronRight size={16} aria-hidden />
              </Link>
            ) : null}
            <button type="button" aria-label="Cerrar aviso" onClick={() => cerrar(a.id)}><X size={16} aria-hidden /></button>
          </div>
        ))}
      </div>
    </Contexto.Provider>
  );
}
