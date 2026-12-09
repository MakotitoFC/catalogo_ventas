'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useCarrito } from '@/components/Carrito';
import { soles } from '@/lib/formato';
import type { DatosCliente, PedidoCreado } from '@/lib/tipos';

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
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviado, setEnviado] = useState<Enviado | null>(null);
  // Una clave por intento de compra: si el cliente toca "Enviar" dos veces, el sistema crea un solo pedido.
  const clave = useRef<string>(crypto.randomUUID());

  const doc = DOCUMENTOS.find((d) => d.v === tipoDoc)!;
  const completo = numDoc.length >= doc.min && numDoc.length <= doc.max;
  const consultado = useRef<string>('');

  async function buscarDocumento() {
    const n = numDoc.trim();
    consultado.current = `${tipoDoc}:${n}`;
    setError(null);
    setAviso(null);
    setVerif('buscando');
    try {
      const d = await pedirJson<DatosCliente>('/api/consulta-documento', { tipo_documento: tipoDoc, numero_documento: n });
      if (consultado.current !== `${tipoDoc}:${n}`) return; // se cambió el número mientras se buscaba
      if (d.nombres_completo && d.fuente !== 'MANUAL') {
        setNombre(d.nombres_completo);
        if (d.direccion) setDireccion(d.direccion);
        if (d.telefono) setTelefono(d.telefono);
        if (d.email) setEmail(d.email);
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
    setNumDoc(limpio.slice(0, doc.max));
    consultado.current = '';
    setVerif('pendiente');
    setAviso(null);
    setError(null);
  }

  function cambiarTipo(v: string) {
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
      const r = await pedirJson<PedidoCreado>(
        '/api/pedidos',
        {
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
    <div className="carrito">
      <section>
        <h1>Tu carrito</h1>
        <ul className="lineas">
          {items.map((i) => (
            <li key={i.id}>
              {i.imagen ? <img src={i.imagen} alt="" /> : <span className="sin-foto" />}
              <div className="linea-datos">
                <Link href={i.tipo === 'PACK' ? '/#packs' : `/producto/${encodeURIComponent(i.slug)}`}>{i.nombre}</Link>
                {i.detalle ? <small>{i.detalle}</small> : null}
                <small>{soles(i.precio)} c/u</small>
              </div>
              <input type="number" min={1} max={99} value={i.cantidad} aria-label={`Cantidad de ${i.nombre}`} onChange={(e) => cambiarCantidad(i.id, Number(e.target.value) || 1)} />
              <strong>{soles(i.precio * i.cantidad)}</strong>
              <button className="enlace" onClick={() => quitar(i.id)} aria-label={`Quitar ${i.nombre}`}>Quitar</button>
            </li>
          ))}
        </ul>
        <p className="total">Subtotal estimado: <strong>{soles(total)}</strong></p>
        <p className="nota">El total final, con promociones y envío, lo confirmamos al recibir tu pedido.</p>
      </section>

      <form onSubmit={enviar} className="formulario">
        <h2>Tus datos</h2>
        <div className="fila">
          <label className="campo corto">
            Documento
            <select value={tipoDoc} onChange={(e) => cambiarTipo(e.target.value)}>
              {DOCUMENTOS.map((d) => (
                <option key={d.v} value={d.v}>{d.t}</option>
              ))}
            </select>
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
        {aviso ? <p className="ok" role="status">{aviso}</p> : null}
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
          <label><input type="radio" checked={entrega === 'DELIVERY'} onChange={() => setEntrega('DELIVERY')} /> Delivery</label>
          <label><input type="radio" checked={entrega === 'RECOJO_TIENDA'} onChange={() => setEntrega('RECOJO_TIENDA')} /> Recojo en tienda</label>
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
        {error ? <p className="error" role="alert">{error}</p> : null}
        <button className="boton" type="submit" disabled={enviando || verif === 'buscando'}>{enviando ? 'Enviando…' : 'Enviar pedido'}</button>
      </form>
    </div>
  );
}
