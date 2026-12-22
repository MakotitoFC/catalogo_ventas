// Muestra visual de un color a partir de su nombre (el sistema solo guarda el nombre, no un código).
// Si el nombre no se reconoce se devuelve null y la ficha muestra el nombre en un recuadro neutro.
const BASE: Record<string, string> = {
  blanco: '#ffffff', negro: '#111111', gris: '#9ca3af', plomo: '#9ca3af', plata: '#c0c4cc', plateado: '#c0c4cc',
  rojo: '#dc2626', vino: '#7f1d1d', guinda: '#7f1d1d', burdeos: '#7f1d1d', granate: '#7f1d1d',
  naranja: '#f97316', anaranjado: '#f97316', amarillo: '#facc15', dorado: '#d4a017', oro: '#d4a017',
  verde: '#16a34a', lima: '#a3e635', 'verde lima': '#a3e635', 'verde agua': '#5eead4', 'verde oliva': '#6b7a2a', oliva: '#6b7a2a', menta: '#98e5c2',
  azul: '#2563eb', 'azul marino': '#1e3a5f', marino: '#1e3a5f', celeste: '#7dd3fc', turquesa: '#14b8a6', cian: '#06b6d4',
  violeta: '#7c3aed', morado: '#7c3aed', lila: '#c4b5fd', lavanda: '#c4b5fd', purpura: '#7c3aed',
  rosa: '#f472b6', rosado: '#f472b6', fucsia: '#d946ef', magenta: '#d946ef', coral: '#fb7185', salmon: '#fda4af',
  marron: '#7c4a21', cafe: '#7c4a21', chocolate: '#4b2e1a', beige: '#e7d8bd', crema: '#f5ecd5', arena: '#d9c7a0', camel: '#c19a6b', khaki: '#bdb76b', caqui: '#bdb76b',
};

function normalizar(t: string) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function mezclar(hex: string, con: string, parte: number) {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const c = [0, 1, 2].map((i) => Math.round(n(hex, i) * (1 - parte) + n(con, i) * parte));
  return `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

export function colorCss(nombre: string): string | null {
  let t = normalizar(nombre);
  let tono: 'claro' | 'oscuro' | null = null;
  if (/\bclaro\b/.test(t)) { tono = 'claro'; t = t.replace(/\bclaro\b/, '').trim(); }
  if (/\boscuro\b/.test(t)) { tono = 'oscuro'; t = t.replace(/\boscuro\b/, '').trim(); }
  let hex = BASE[t];
  if (!hex) {
    // Prueba por el nombre más largo que contenga el texto ("verde lima intenso" → "verde lima").
    const clave = Object.keys(BASE).filter((k) => t.includes(k)).sort((a, b) => b.length - a.length)[0];
    hex = clave ? BASE[clave] : '';
  }
  if (!hex) return null;
  if (tono === 'claro') return mezclar(hex, '#ffffff', 0.45);
  if (tono === 'oscuro') return mezclar(hex, '#000000', 0.4);
  return hex;
}
