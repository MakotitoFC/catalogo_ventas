'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Cloudflare Turnstile: comprueba que quien usa el formulario es una persona, casi siempre sin pedirle nada.
 * Doc: https://developers.cloudflare.com/turnstile/
 *
 * - La clave pública del sitio (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) es pública por diseño; la clave secreta vive solo en el backend.
 * - Sin clave del sitio, no se muestra nada y no se manda token (el backend solo lo exige si tiene su clave secreta).
 * - Cada token sirve una sola vez: se pide uno nuevo antes de cada consulta de documento y antes de enviar el pedido.
 */

type OpcionesTurnstile = {
  sitekey: string;
  execution?: 'render' | 'execute';
  appearance?: 'always' | 'execute' | 'interaction-only';
  language?: string;
  callback?: (token: string) => void;
  'error-callback'?: (codigo?: string) => void;
  'expired-callback'?: () => void;
  'timeout-callback'?: () => void;
};

type ApiTurnstile = {
  render: (contenedor: HTMLElement, opciones: OpcionesTurnstile) => string;
  execute: (idWidget: string) => void;
  reset: (idWidget: string) => void;
  remove: (idWidget: string) => void;
};

declare global {
  interface Window {
    turnstile?: ApiTurnstile;
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
export const CLAVE_SITIO = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? '';

let cargaScript: Promise<ApiTurnstile> | null = null;

function cargarScript(): Promise<ApiTurnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!cargaScript) {
    cargaScript = new Promise<ApiTurnstile>((resolver, rechazar) => {
      const s = document.createElement('script');
      s.src = SCRIPT;
      s.async = true;
      s.onload = () => (window.turnstile ? resolver(window.turnstile) : rechazar(new Error('Turnstile no se inició.')));
      s.onerror = () => {
        cargaScript = null; // permite reintentar (por ejemplo, tras un corte de red)
        rechazar(new Error('No se pudo cargar la verificación.'));
      };
      document.head.appendChild(s);
    });
  }
  return cargaScript;
}

const ESPERA_MS = 25_000;

/**
 * Devuelve `contenedor` (la referencia del `<div>` donde vive el widget, que solo se ve si hace falta un desafío) y
 * `pedirToken()`, que entrega un token nuevo (o `undefined` si Turnstile no está activado en este sitio).
 */
export function useTurnstile() {
  const contenedor = useRef<HTMLDivElement>(null);
  const idWidget = useRef<string | null>(null);
  const espera = useRef<{ ok: (t: string) => void; fallo: (e: Error) => void } | null>(null);

  useEffect(() => {
    if (!CLAVE_SITIO) return;
    return () => {
      if (idWidget.current && window.turnstile) window.turnstile.remove(idWidget.current);
      idWidget.current = null;
    };
  }, []);

  const pedirToken = useCallback(async (): Promise<string | undefined> => {
    if (!CLAVE_SITIO) return undefined;
    const api = await cargarScript();
    const el = contenedor.current;
    if (!el) throw new Error('No se pudo iniciar la verificación.');

    if (!idWidget.current) {
      idWidget.current = api.render(el, {
        sitekey: CLAVE_SITIO,
        execution: 'execute', // el token se genera cuando se pide, no al cargar la página
        appearance: 'interaction-only', // solo se ve si hay que resolver un desafío
        language: 'es',
        callback: (t) => espera.current?.ok(t),
        'error-callback': () => espera.current?.fallo(new Error('No pudimos verificar que eres una persona. Recarga la página e inténtalo de nuevo.')),
        'expired-callback': () => undefined,
        'timeout-callback': () => espera.current?.fallo(new Error('La verificación tardó demasiado. Inténtalo de nuevo.')),
      });
    } else {
      api.reset(idWidget.current); // un token ya usado no sirve: se pide uno nuevo
    }
    const id = idWidget.current;

    return new Promise<string>((ok, fallo) => {
      const limite = setTimeout(() => {
        espera.current = null;
        fallo(new Error('La verificación tardó demasiado. Inténtalo de nuevo.'));
      }, ESPERA_MS);
      espera.current = {
        ok: (t) => {
          clearTimeout(limite);
          espera.current = null;
          ok(t);
        },
        fallo: (e) => {
          clearTimeout(limite);
          espera.current = null;
          fallo(e);
        },
      };
      api.execute(id);
    });
  }, []);

  return { contenedor, pedirToken };
}
