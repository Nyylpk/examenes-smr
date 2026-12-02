// Pantalla de resultado: nota en un anillo, aciertos por tema y revisión pregunta a pregunta.
import { useState, type CSSProperties } from 'react';
import { etiquetaTema, type Asignatura } from '../lib/banco';
import { LETRAS, estadoItem, formatoNota, formatoTiempo, type Item } from '../lib/examen';
import type { DatosResultado, Test } from './App';

interface Props {
  test: Test;
  asig: Asignatura;
  datos: DatosResultado;
  onRepetirFalladas: () => void;
  onOtro: () => void;
  onInicio: () => void;
}

type Filtro = 'todas' | 'falladas' | 'blanco';

const FILTROS: { valor: Filtro; texto: string }[] = [
  { valor: 'todas', texto: 'Todas' },
  { valor: 'falladas', texto: 'Falladas' },
  { valor: 'blanco', texto: 'En blanco' },
];

function textoOpcion(item: Item, pos: number): string {
  return LETRAS[pos] + ') ' + item.p.o[item.orden[pos] ?? 0];
}

export default function Resultado({ test, asig, datos, onRepetirFalladas, onOtro, onInicio }: Props) {
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const { cuenta: c, nota } = datos;
  const total = test.items.length;
  const aprobado = nota >= 5;
  const aRepetir = c.fallos + c.blancos;
  const respuesta = (i: number) => test.respuestas[i] ?? -1;

  // Aciertos por tema, en el orden de los temas de la asignatura.
  const porTema: Record<string, { total: number; bien: number }> = {};
  test.items.forEach((item, i) => {
    const d = (porTema[item.p.t] ??= { total: 0, bien: 0 });
    d.total++;
    if (respuesta(i) === item.correcta) d.bien++;
  });

  const revisadas = test.items
    .map((item, i) => ({ item, i, estado: estadoItem(item, respuesta(i)) }))
    .filter(({ estado }) => filtro === 'todas' || (filtro === 'falladas' ? estado === 'mal' : estado === 'blanco'));

  const pen = test.penalizacion;

  return (
    <section className="pantalla">
      <h1>Resultado</h1>
      <p className="nota-suave">
        {test.titulo} · {total} preguntas{datos.porTiempo && ' · Se acabó el tiempo'}
      </p>

      <div className="resumen">
        {/* --nota le dice al CSS cuánto rellenar el anillo (de 0 a 10). */}
        <div className={'resumen-nota ' + (aprobado ? 'ok' : 'mal')} style={{ '--nota': nota } as CSSProperties}>
          <span className="resumen-etiqueta">Nota</span>
          <span className="resumen-valor">{formatoNota(nota)}</span>
          <span className={'resumen-detalle ' + (aprobado ? 'ok' : 'mal')}>{aprobado ? 'Aprobado' : 'Suspenso'}</span>
        </div>
        <div className="resumen-datos">
          <div>
            <span className="dato ok">{c.aciertos}</span>
            <span>aciertos</span>
          </div>
          <div>
            <span className="dato mal">{c.fallos}</span>
            <span>fallos</span>
          </div>
          <div>
            <span className="dato">{c.blancos}</span>
            <span>en blanco</span>
          </div>
          <div>
            <span className="dato">{formatoTiempo(datos.duracion)}</span>
            <span>tiempo</span>
          </div>
        </div>
      </div>
      <p className="nota-suave">
        {pen > 0
          ? `Penalización aplicada: cada fallo resta ${pen === 0.25 ? '1/4' : '1/3'} de acierto. Las preguntas en blanco no restan.`
          : 'Sin penalización por fallo.'}
      </p>

      <div className="bloque">
        <h2>Por temas</h2>
        <div className="desglose">
          {asig.temas.map((t) => {
            const d = porTema[t.id];
            if (!d) return null;
            const pct = Math.round((d.bien / d.total) * 100);
            const nivel = pct >= 70 ? '' : pct >= 50 ? 'medio' : 'bajo';
            return (
              <div className="fila-tema" key={t.id}>
                <span className="fila-tema-nombre">{etiquetaTema(asig, t)}</span>
                <span className="fila-tema-dato">
                  {d.bien}/{d.total} ({pct} %)
                </span>
                <div className="fila-tema-barra">
                  <span className={nivel} style={{ width: pct + '%' }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="botonera">
        {aRepetir > 0 && (
          <button type="button" className="boton primario con-flecha" onClick={onRepetirFalladas}>
            Repetir falladas y en blanco ({aRepetir})
          </button>
        )}
        <button type="button" className="boton" onClick={onOtro}>
          Otro examen igual
        </button>
        <button type="button" className="boton" onClick={onInicio}>
          Volver al inicio
        </button>
      </div>

      <div className="bloque">
        <div className="bloque-cabecera">
          <h2>Revisión</h2>
          <div className="filtros">
            {FILTROS.map((f) => (
              <button key={f.valor} type="button" className={'filtro' + (filtro === f.valor ? ' activo' : '')} onClick={() => setFiltro(f.valor)}>
                {f.texto}
              </button>
            ))}
          </div>
        </div>
        <ol className="revision">
          {revisadas.map(({ item, i, estado }) => {
            const tema = asig.temaPorId[item.p.t];
            return (
              <li key={i} className={estado}>
                <div className="rev-cabecera">
                  Pregunta {i + 1}
                  {tema && ' · ' + etiquetaTema(asig, tema)}
                </div>
                <p className="rev-pregunta">{item.p.q}</p>
                {estado === 'blanco' ? (
                  <p className="rev-linea">
                    <span className="etq">Tu respuesta: </span>en blanco
                  </p>
                ) : (
                  <p className={'rev-linea ' + (estado === 'mal' ? 'tuya-mal' : 'correcta')}>
                    <span className="etq">Tu respuesta: </span>
                    <span className="valor">{textoOpcion(item, respuesta(i))}</span>
                  </p>
                )}
                {estado !== 'ok' && (
                  <p className="rev-linea correcta">
                    <span className="etq">Correcta: </span>
                    <span className="valor">{textoOpcion(item, item.correcta)}</span>
                  </p>
                )}
                {item.p.e && <p className="rev-explicacion">{item.p.e}</p>}
              </li>
            );
          })}
          {revisadas.length === 0 && <li>{filtro === 'falladas' ? 'No has fallado ninguna.' : 'No has dejado ninguna en blanco.'}</li>}
        </ol>
      </div>
    </section>
  );
}
