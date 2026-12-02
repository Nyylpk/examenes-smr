// Pantalla del examen: una pregunta cada vez, con su progreso, reloj y botones.
import { useEffect, useRef } from 'react';
import { etiquetaTema, type Asignatura } from '../lib/banco';
import { LETRAS, contar, formatoTiempo } from '../lib/examen';
import type { Test } from './App';

interface Props {
  test: Test;
  asig: Asignatura;
  ahora: number;
  onResponder: (pos: number) => void;
  onSiguiente: () => void;
  onAnterior: () => void;
  onIr: (i: number) => void;
  onEntregar: () => void;
  onSalir: () => void;
}

export default function Examen({ test, asig, ahora, onResponder, onSiguiente, onAnterior, onIr, onEntregar, onSalir }: Props) {
  const i = test.actual;
  const item = test.items[i]!;
  const total = test.items.length;
  const inmediata = test.modo !== 'examen';
  const corregida = test.corregida[i] ?? false;
  const respuesta = test.respuestas[i] ?? -1;
  const ultima = i === total - 1;
  const tema = asig.temaPorId[item.p.t];
  const c = contar(test.items, test.respuestas, test.corregida);
  const hechas = inmediata ? c.corregidas : c.respondidas;
  const restante = test.limite > 0 ? test.limite - (ahora - test.inicio) : 0;
  const bien = respuesta === item.correcta;
  const siguienteRef = useRef<HTMLButtonElement>(null);

  // En práctica, tras responder, el foco pasa a "Siguiente" para seguir con Intro.
  useEffect(() => {
    if (inmediata && corregida) siguienteRef.current?.focus();
  }, [inmediata, corregida, i]);

  return (
    <section className="pantalla">
      <div className="barra-test">
        <div className="barra-test-info">
          <span className="test-titulo">{test.titulo}</span>
          <span className="separador">·</span>
          <span className="test-progreso">
            Pregunta {i + 1} de {total}
          </span>
        </div>
        <div className="barra-test-derecha">
          {test.limite > 0 && (
            <span className={'reloj' + (restante <= Math.min(60000, test.limite * 0.1) ? ' poco' : '')}>{formatoTiempo(restante)}</span>
          )}
          {inmediata && (
            <span className="marcador">
              <span className="ok">{c.aciertos}</span> bien · <span className="mal">{c.fallos}</span> mal
            </span>
          )}
          <button type="button" className="enlace" onClick={onSalir}>
            Salir
          </button>
        </div>
      </div>
      <div className="progreso" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={hechas}>
        <div className="progreso-relleno" style={{ width: (hechas / total) * 100 + '%' }} />
      </div>

      {/* La key hace que React cree la tarjeta de nuevo en cada pregunta, y así se anima al entrar. */}
      <article className="tarjeta-pregunta" key={test.inicio + '-' + i}>
        {tema && <p className="pregunta-tema">{etiquetaTema(asig, tema)}</p>}
        <h2 className="pregunta-texto">{item.p.q}</h2>
        <div className="opciones" role="group" aria-label="Opciones">
          {item.orden.map((original, pos) => {
            let clase = 'opcion';
            if (inmediata && corregida) {
              if (pos === item.correcta) clase += ' correcta';
              else if (pos === respuesta) clase += ' incorrecta';
            } else if (pos === respuesta) {
              clase += ' elegida';
            }
            return (
              <button key={pos} type="button" className={clase} disabled={inmediata && corregida} onClick={() => onResponder(pos)}>
                <span className="opcion-letra">{LETRAS[pos]}</span>
                <span>{item.p.o[original]}</span>
              </button>
            );
          })}
        </div>
        <div aria-live="polite">
          {inmediata && corregida && (
            <div className={'explicacion ' + (bien ? 'ok' : 'mal')}>
              <strong>{bien ? 'Correcto.' : 'Incorrecto.'}</strong>
              {!bien && ` La respuesta correcta es la ${LETRAS[item.correcta]}.`}
              {item.p.e && <p>{item.p.e}</p>}
            </div>
          )}
        </div>
      </article>

      <div className="botonera botonera-test">
        {!inmediata && (
          <button type="button" className="boton" disabled={i === 0} onClick={onAnterior}>
            Anterior
          </button>
        )}
        <button
          ref={siguienteRef}
          type="button"
          className="boton primario con-flecha"
          disabled={inmediata ? !corregida : ultima}
          onClick={onSiguiente}
        >
          {inmediata && ultima ? 'Ver resultado' : 'Siguiente'}
        </button>
        {!(inmediata && ultima && corregida) && (
          <button type="button" className="boton peligro" onClick={onEntregar}>
            {inmediata ? 'Terminar' : 'Entregar'}
          </button>
        )}
      </div>

      {!inmediata && (
        <div className="navegador">
          {test.items.map((_, n) => (
            <button
              key={n}
              type="button"
              className={'nav-num' + ((test.respuestas[n] ?? -1) !== -1 ? ' respondida' : '') + (n === i ? ' actual' : '')}
              aria-label={'Ir a la pregunta ' + (n + 1)}
              onClick={() => onIr(n)}
            >
              {n + 1}
            </button>
          ))}
        </div>
      )}

      <p className="nota-suave atajos">
        Atajos: teclas <kbd>1</kbd>–<kbd>4</kbd> o <kbd>A</kbd>–<kbd>D</kbd> para responder, <kbd>Intro</kbd> para seguir.
      </p>
    </section>
  );
}
