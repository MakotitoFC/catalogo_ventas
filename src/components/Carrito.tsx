'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type ItemCarrito = {
  /** Identificador de la variante o del pack. */
  id: string;
  tipo: 'VARIANTE' | 'PACK';
  slug: string;
  nombre: string;
  detalle: string;
  /** Precio que se vio al agregar; solo orientativo: el sistema vuelve a calcularlo al recibir el pedido. */
  precio: number;
  cantidad: number;
  imagen?: string | null;
};

type Ctx = {
  items: ItemCarrito[];
  cantidadTotal: number;
  total: number;
  listo: boolean;
  agregar: (i: Omit<ItemCarrito, 'cantidad'>, cantidad?: number) => void;
  cambiarCantidad: (id: string, cantidad: number) => void;
  quitar: (id: string) => void;
  vaciar: () => void;
};

const Contexto = createContext<Ctx | null>(null);
const CLAVE = 'catalogo_carrito_v2';

export function ProveedorCarrito({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
      if (Array.isArray(guardado)) setItems(guardado);
    } catch {
      /* carrito dañado: se empieza vacío */
    }
    setListo(true);
  }, []);

  useEffect(() => {
    if (listo) localStorage.setItem(CLAVE, JSON.stringify(items));
  }, [items, listo]);

  const agregar = useCallback<Ctx['agregar']>((i, cantidad = 1) => {
    setItems((prev) => {
      const ya = prev.find((p) => p.id === i.id);
      if (ya) return prev.map((p) => (p.id === i.id ? { ...p, cantidad: p.cantidad + cantidad } : p));
      return [...prev, { ...i, cantidad }];
    });
  }, []);
  const cambiarCantidad = useCallback<Ctx['cambiarCantidad']>((id, c) => {
    setItems((prev) => (c <= 0 ? prev.filter((p) => p.id !== id) : prev.map((p) => (p.id === id ? { ...p, cantidad: Math.min(c, 99) } : p))));
  }, []);
  const quitar = useCallback<Ctx['quitar']>((id) => setItems((prev) => prev.filter((p) => p.id !== id)), []);
  const vaciar = useCallback(() => setItems([]), []);

  const valor = useMemo<Ctx>(
    () => ({
      items,
      listo,
      cantidadTotal: items.reduce((s, i) => s + i.cantidad, 0),
      total: items.reduce((s, i) => s + i.cantidad * i.precio, 0),
      agregar,
      cambiarCantidad,
      quitar,
      vaciar,
    }),
    [items, listo, agregar, cambiarCantidad, quitar, vaciar],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useCarrito(): Ctx {
  const c = useContext(Contexto);
  if (!c) throw new Error('useCarrito debe usarse dentro de ProveedorCarrito');
  return c;
}
