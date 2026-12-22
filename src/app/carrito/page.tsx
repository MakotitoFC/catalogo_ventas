'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useCarrito } from '@/components/Carrito';
import { useTurnstile } from '@/components/Turnstile';
import { soles } from '@/lib/formato';
import type { DatosCliente, PedidoCreado } from '@/lib/tipos';
import BarraTitulo from '@/components/BarraTitulo';
import { useAvisos } from '@/components/Avisos';
import { Send, Trash2 } from 'lucide-react';
import { Cantidad, Casilla, Desplegable } from '@/components/ui';

type Enviado = PedidoCreado['pedido'];

// Largo de cada documento. La consulta arranca sola cuando el número está completo.
const DOCUMENTOS = [
  { v: '1', t: 'DNI', min: 8, max: 8, soloDigitos: true },
  { v: '6', t: 'RUC', min: 11, max: 11, soloDigitos: true },
  { v: '4', t: 'Carné de extranjería', min: 9, max: 12, soloDigitos: false },
];

/** Estado de la verificación del documento: solo se puede enviar con "encontrado" o "manual". */
type Verificacion = 'pendiente' | 'buscando' | 'encontrado' | 'manual' | 'invalido' | 'error';

async function pedirJson<T>(url: string, cuerpo: unknown, cabeceras: Record<string, string> = {}): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...cabeceras }, body: JSON.stringify(cuerpo) });
  const j = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw Object.assign(new Error(j.error ?? 'No se pudo completar la solicitud.'), { estado: r.status });
  return j;
}

export default function PaginaCarrito() {
  const { items, total, listo, cambiarCantidad, quitar, vaciar } = useCarrito();
  const { contenedor: contenedorTurnstile, pedirToken } = useTurnstile();
  const [tipoDoc, setTipoDoc] = useState('1');
  const [numDoc, setNumDoc] = useState('');
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [referencia, setReferencia] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [entrega, setEntrega] = useState<'DELIVERY' | 'RECOJO_TIENDA'>('DELIVERY');
  const [nota, setNota] = useState('');
  const [verif, setVerif] = useState<Verificacion>('pendiente');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { avisar } = useAvisos();
  const setAviso = (m: string | null) => { if (m) avisar(m); };
  const [enviado, setEnviado] = useState<Enviado | null>(null);
  const [paso, setPaso] = useState<'carrito' | 'datos'>('carrito');
  // Una clave por intento de compra: si el cliente toca "Enviar" dos veces, el sistema crea un solo pedido.
  const clave = useRef<string>(crypto.randomUUID());

  const doc = DOCUMENTOS.find((d) => d.v === tipoDoc)!;
  const completo = numDoc.length >= doc.min && numDoc.length <= doc.max;
  const consultado = useRef<string>('');
  // Lo que se rellenó solo con la consulta del documento: si el número cambia, eso se borra (lo que la persona escribió a mano se queda).
  const rellenado = useRef<{ nombre: string; direccion: string; telefono: string; email: string } | null>(null);

  function limpiarRellenado() {
    const r = rellenado.current;
    if (!r) return;
    setNombre('');
    setDireccion((v) => (v === r.direccion ? '' : v));
    setTelefono((v) => (v === r.telefono ? '' : v));
    setEmail((v) => (v === r.email ? '' : v));
    rellenado.current = null;
  }

  async function buscarDocumento() {
    const n = numDoc.trim();
    consultado.current = `${tipoDoc}:${n}`;
    setError(null);
    setAviso(null);
    setVerif('buscando');
    try {
      const token = await pedirToken(); // Turnstile: un token nuevo por consulta
      const d = await pedirJson<DatosCliente>('/api/consulta-documento', { tipo_documento: tipoDoc, numero_documento: n, turnstile_token: token });
      if (consultado.current !== `${tipoDoc}:${n}`) return; // se cambió el número mientras se buscaba
      if (d.nombres_completo && d.fuente !== 'MANUAL') {
        setNombre(d.nombres_completo);
        if (d.direccion) setDireccion(d.direccion);
        if (d.telefono) setTelefono(d.telefono);
        if (d.email) setEmail(d.email);
        rellenado.current = { nombre: d.nombres_completo, direccion: d.direccion ?? '', telefono: d.telefono ?? '', email: d.email ?? '' };
        setVerif('encontrado');
        setAviso(d.cliente_recurrente ? '¡Qué bueno verte de nuevo! Completamos tus datos.' : 'Datos encontrados. Completa lo que falte.');
      } else {
        // El sistema respondió que no tiene datos de esta persona (el documento sí es válido): se escriben a mano.
        setVerif('manual');
        setAviso('No encontramos tus datos. Escríbelos a mano.');
      }
    } catch (e) {
      if (consultado.current !== `${tipoDoc}:${n}`) return;
      const mensaje = e instanceof Error ? e.message : 'No se pudo verificar el documento.';
      // 400 = el documento no existe o no es válido: no se deja seguir. Cualquier otro fallo: no se pudo verificar, reintentar.
      setVerif((e as { estado?: number }).estado === 400 ? 'invalido' : 'error');
      setError(mensaje);
    }
  }

  // Al completar el número, se consulta sola (sin botón). El carnet espera un momento por si sigue escribiendo.
  useEffect(() => {
    if (!completo || consultado.current === `${tipoDoc}:${numDoc}`) return;
    const t = setTimeout(() => void buscarDocumento(), doc.v === '4' ? 600 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipoDoc, numDoc, completo]);

  function cambiarNumero(valor: string) {
    const limpio = doc.soloDigitos ? valor.replace(/\D/g, '') : valor.replace(/[^A-Za-z0-9]/g, '');
    if (limpio !== numDoc) limpiarRellenado();
    setNumDoc(limpio.slice(0, doc.max));
    consultado.current = '';
    setVerif('pendiente');
    setAviso(null);
    setError(null);
  }

  function cambiarTipo(v: string) {
    limpiarRellenado();
    setTipoDoc(v);
    setNumDoc('');
    consultado.current = '';
    setVerif('pendiente');
    setAviso(null);
    setError(null);
  }

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    if (items.length === 0) return;
    if (!completo) return setError('Escribe tu documento completo.');
    if (verif === 'buscando') return setError('Estamos verificando tu documento, espera un momento.');
    if (verif === 'invalido') return setError('El documento no existe o no es válido. Corrígelo para continuar.');
    if (verif !== 'encontrado' && verif !== 'manual') return setError('No pudimos verificar tu documento. Vuelve a intentarlo.');
    if (!nombre.trim()) return setError('Escribe tu nombre completo.');
    if (entrega === 'DELIVERY' && !direccion.trim()) return setError('Escribe la dirección de entrega.');
    if (telefono.replace(/\D/g, '').length < 9) return setError('Escribe un teléfono de 9 dígitos.');
    setEnviando(true);
    try {
      const token = await pedirToken(); // Turnstile: un token nuevo por pedido
      const r = await pedirJson<PedidoCreado>(
        '/api/pedidos',
        {
          turnstile_token: token,
          tipo_documento: tipoDoc,
          numero_documento: numDoc.trim(),
          nombres_completo: nombre.trim(),
          // El contrato pide dirección siempre; en recojo se manda una marca clara.
          direccion: entrega === 'DELIVERY' ? direccion.trim() : direccion.trim() || 'RECOJO EN TIENDA',
          referencia,
          telefono: telefono.trim(),
          email,
          modalidad_entrega: entrega,
          observacion_cliente: nota,
          items: items.map((i) => (i.tipo === 'PACK' ? { producto_pack_id: i.id, cantidad: i.cantidad } : { producto_variante_id: i.id, cantidad: i.cantidad })),
        },
        { 'Idempotency-Key': clave.current },
      );
      setEnviado(r.pedido);
      vaciar();
      clave.current = crypto.randomUUID();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo enviar el pedido.');
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <section className="exito">
        <h1>¡Pedido recibido!</h1>
        <p>
          Tu código es <strong>{enviado.codigo_pedido}</strong>.
        </p>
        <p>
          {enviado.modalidad_entrega === 'DELIVERY'
            ? 'Te escribiremos por WhatsApp con el costo del envío para que confirmes tu pedido.'
            : 'Te avisaremos cuando tu pedido esté listo para recoger en tienda.'}
        </p>
        <Link className="boton" href="/">Seguir viendo productos</Link>
      </section>
    );
  }

  if (!listo) return <p>Cargando…</p>;
  if (items.length === 0) {
    return (
      <section className="exito">
        <h1>Tu carrito está vacío</h1>
        <Link className="boton" href="/">Ver productos</Link>
      </section>
    );
  }

  return (
    <>
      <BarraTitulo titulo={paso === 'carrito' ? 'Mi carrito' : 'Tus datos'} alVolver={paso === 'datos' ? () => setPaso('carrito') : undefined} />
      <div className="paso-carrito" hidden={paso !== 'carrito'}>
        <ul className="lineas">
          {items.map((i) => (
            <li key={i.id}>
              <div className="linea-arriba">
                {i.imagen ? <img src={i.imagen} alt="" /> : <span className="sin-foto" />}
                <div className="linea-datos">
                  <Link href={i.tipo === 'PACK' ? '/#packs' : `/producto/${encodeURIComponent(i.slug)}`}>{i.nombre}</Link>
                  {i.detalle ? <small>{i.detalle}</small> : null}
                  <strong className="linea-total">{soles(i.precio * i.cantidad)}</strong>
                </div>
              </div>
              <div className="linea-abajo">
                <small>{soles(i.precio)} c/u</small>
                <div className="linea-acciones">
                  <button className="quitar" onClick={() => quitar(i.id)} aria-label={`Quitar ${i.nombre}`}><Trash2 size={17} aria-hidden /></button>
                  <Cantidad etiqueta={`Cantidad de ${i.nombre}`} valor={i.cantidad} onChange={(n) => cambiarCantidad(i.id, n)} />
                </div>
              </div>
            </li>
          ))}
        </ul>
        <section className="resumen" aria-label="Resumen del pedido">
          <h2>Resumen del pedido</h2>
          <div><span>Subtotal</span><strong>{soles(total)}</strong></div>
          <div><span>Envío</span><span>Se confirma al recibir tu pedido</span></div>
          <div className="total"><span>Total estimado</span><strong>{soles(total)}</strong></div>
          <p className="nota">El total final, con promociones y envío, lo confirmamos al recibir tu pedido.</p>
          <button type="button" className="boton grande" onClick={() => { setPaso('datos'); window.scrollTo({ top: 0 }); }}>Continuar</button>
        </section>
      </div>

      <form onSubmit={enviar} className="formulario" hidden={paso !== 'datos'}>
        <div className="fila">
          <label className="campo corto">
            Documento
            <Desplegable titulo="Documento" valor={tipoDoc} opciones={DOCUMENTOS.map((d) => ({ id: d.v, label: d.t }))} onChange={(v) => v && cambiarTipo(v)} />
          </label>
          <label className="campo">
            Número
            <input inputMode={doc.soloDigitos ? 'numeric' : 'text'} value={numDoc} onChange={(e) => cambiarNumero(e.target.value)} maxLength={doc.max} />
          </label>
          {verif === 'error' ? (
            <button type="button" className="boton secundario" onClick={() => void buscarDocumento()}>Reintentar</button>
          ) : null}
        </div>
        {verif === 'buscando' ? <p className="nota" role="status">Verificando tu documento…</p> : null}
        <label className="campo">
          Nombre completo
          {/* Si el sistema ya conoce a la persona, el nombre viene de su documento y no se edita. */}
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} readOnly={verif === 'encontrado'} disabled={verif !== 'encontrado' && verif !== 'manual'} autoComplete="name" />
        </label>
        <label className="campo">
          Teléfono (WhatsApp)
          <input inputMode="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} autoComplete="tel" />
        </label>
        <label className="campo">
          Correo (opcional)
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <fieldset className="entrega">
          <legend>¿Cómo lo recibes?</legend>
          <Casilla tipo="radio" name="entrega" checked={entrega === 'DELIVERY'} onChange={() => setEntrega('DELIVERY')}>Delivery</Casilla>
          <Casilla tipo="radio" name="entrega" checked={entrega === 'RECOJO_TIENDA'} onChange={() => setEntrega('RECOJO_TIENDA')}>Recojo en tienda</Casilla>
        </fieldset>
        {entrega === 'DELIVERY' ? (
          <>
            <label className="campo">
              Dirección de entrega
              <input value={direccion} onChange={(e) => setDireccion(e.target.value)} autoComplete="street-address" />
            </label>
            <label className="campo">
              Referencia (opcional)
              <input value={referencia} onChange={(e) => setReferencia(e.target.value)} />
            </label>
          </>
        ) : null}
        <label className="campo">
          Comentario (opcional)
          <textarea rows={2} value={nota} onChange={(e) => setNota(e.target.value)} />
        </label>
        {/* Verificación de Cloudflare: invisible; solo aparece si hay que resolver un desafío. */}
        <div ref={contenedorTurnstile} />
        {error ? <p className="error" role="alert">{error}</p> : null}
        <button className="boton grande" type="submit" disabled={enviando || verif === 'buscando'}><Send size={18} aria-hidden />{enviando ? 'Enviando…' : 'Enviar pedido'}</button>
      </form>
    </>
  );
}
