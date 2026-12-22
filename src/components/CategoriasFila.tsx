'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

type Item = { id: string; label: string; href: string };

/** Categorías en una sola fila (solo texto). Si no caben, aparecen "<" y ">" para moverse. */
export default function CategoriasFila({ items, activo, hrefTodas }: { items: Item[]; activo?: string; hrefTodas: string }) {
  const pista = useRef<HTMLDivElement>(null);
  const [izq, setIzq] = useState(false);
  const [der, setDer] = useState(false);

  const medir = useCallback(() => {
    const e = pista.current;
    if (!e) return;
    setIzq(e.scrollLeft > 4);
    setDer(e.scrollLeft + e.clientWidth < e.scrollWidth - 4);
  }, []);

  useEffect(() => {
    medir();
    const e = pista.current;
    // La categoría activa queda a la vista.
    e?.querySelector<HTMLElement>('.activa')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [medir, items.length]);

  const mover = (dir: 1 | -1) => pista.current?.scrollBy({ left: dir * Math.max(160, (pista.current?.clientWidth ?? 300) * 0.7), behavior: 'smooth' });

  return (
    <div className="categorias-fila">
      <button type="button" className="flecha" aria-label="Categorías anteriores" onClick={() => mover(-1)} hidden={!izq}>
        <ChevronLeft size={20} aria-hidden />
      </button>
      <div className="pista" ref={pista} onScroll={medir}>
        <Link href={hrefTodas} className={`categoria${activo ? '' : ' activa'}`}>Todo</Link>
        {items.map((i) => (
          <Link key={i.id} href={i.href} className={`categoria${i.id === activo ? ' activa' : ''}`}>{i.label}</Link>
        ))}
      </div>
      <button type="button" className="flecha" aria-label="Más categorías" onClick={() => mover(1)} hidden={!der}>
        <ChevronRight size={20} aria-hidden />
      </button>
    </div>
  );
}
