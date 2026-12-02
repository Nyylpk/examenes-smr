// Pantalla de inicio: elegir asignatura, temas y ajustes, y ver los últimos resultados.
import { useMemo } from 'react';
import {
  asignaturas,
  conGrupos,
  grupoDe,
  grupos,
  gruposSeleccionados,
  porId,
  porTrimestres,
  porUnidades,
  preguntasDisponibles,
  subtitulo,
  type Asignatura,
  type Grupo,
} from '../lib/banco';
import type { Config, EntradaHistorial, Fallos } from '../lib/almacen';
import { formatoFecha, formatoNota, numeroElegido, opcionesNumero } from '../lib/examen';

interface Props {
  asig: Asignatura;
  config: Config;
  onConfig: (config: Config) => void;
  fallos: Fallos;
  historial: EntradaHistorial[];
  aviso: string;
  onEmpezar: () => void;
  onRepasar: () => void;
  onBorrarHistorial: () => void;
}

const TOTAL_PREGUNTAS = asignaturas.reduce((n, a) => n + a.preguntas.length, 0);
const TOTAL_UNIDADES = asignaturas.reduce((n, a) => n + a.unidades.length, 0);

const NOMBRE_MODO = { practica: 'Práctica', examen: 'Examen', repaso: 'Repaso' } as const;

export default function Inicio({ asig, config, onConfig, fallos, historial, aviso, onEmpezar, onRepasar, onBorrarHistorial }: Props) {
  const trimestres = porTrimestres(asig);
  const femenino = porUnidades(asig) && !trimestres;
  const seleccion = gruposSeleccionados(asig, config);
  const disponibles = preguntasDisponibles(asig, config).length;
  const nFallos = asig.preguntas.filter((p) => (fallos[p.id] ?? 0) > 0).length;

  // Cuántas preguntas tiene cada unidad o tema (se recalcula solo al cambiar de asignatura).
  const cuantas = useMemo(() => {
    const n: Record<string, number> = {};
    for (const p of asig.preguntas) {
      const g = grupoDe(asig, p);
      n[g] = (n[g] ?? 0) + 1;
    }
    return n;
  }, [asig]);

  function marcar(ids: string[]) {
    onConfig(conGrupos(config, asig, ids));
  }

  function alternar(id: string, marcado: boolean) {
    marcar(marcado ? [...seleccion.filter((x) => x !== id), id] : seleccion.filter((x) => x !== id));
  }

  function fila(g: Grupo) {
    return (
      <label className="tema" key={g.id}>
        <input type="checkbox" checked={seleccion.includes(g.id)} onChange={(e) => alternar(g.id, e.target.checked)} />
        <span className="tema-texto">
          <span className="tema-ap">{g.ap}</span>
          {g.nombre}
        </span>
        <span className="tema-num">{cuantas[g.id] ?? 0}</span>
      </label>
    );
  }

  // En Montaje, los temas se agrupan por trimestre, con un botón para elegir solo ese.
  function listaGrupos() {
    const todos = grupos(asig);
    if (!trimestres) return todos.map(fila);
    const puestos = new Set<string>();
    const bloques = asig.evaluaciones.flatMap((ev) => {
      const ids = ev.unidades.filter((id) => todos.some((g) => g.id === id));
      if (ids.length === 0) return [];
      ids.forEach((id) => puestos.add(id));
      return [
        <div key={ev.id} className="grupo-evaluacion">
          <span>{ev.nombre}</span>
          <button type="button" className="enlace" onClick={() => marcar(ids)}>
            Solo este
          </button>
        </div>,
        ...todos.filter((g) => ids.includes(g.id)).map(fila),
      ];
    });
    return [...bloques, ...todos.filter((g) => !puestos.has(g.id)).map(fila)];
  }

  const numero = numeroElegido(config.numero, disponibles);

  return (
    <section className="pantalla">
      <div className="hero">
        <h1>
          Preparar <span className="degradado">examen</span>
        </h1>
        <p className="nota-suave">Elige asignatura, temas y modo. Las preguntas y las respuestas salen en distinto orden cada vez.</p>
        <div className="hero-datos">
          <span className="hero-dato"><b>{TOTAL_PREGUNTAS.toLocaleString('es-ES')}</b> preguntas</span>
          <span className="hero-dato"><b>{asignaturas.length}</b> asignaturas</span>
          <span className="hero-dato"><b>{TOTAL_UNIDADES}</b> unidades y temas</span>
        </div>
      </div>

      <div className="bloque">
        <div className="titulo-paso">
          <span className="paso">1</span>
          <h2>Asignatura</h2>
        </div>
        <div className="asignaturas">
          {asignaturas.map((a) => (
            <button
              key={a.id}
              type="button"
              className="asignatura"
              data-asig={a.id}
              aria-pressed={a.id === asig.id}
              onClick={() => onConfig({ ...config, asignatura: a.id })}
            >
              <span className="asignatura-nombre">{a.nombre}</span>
              <span className="asignatura-unidad">{subtitulo(a)}</span>
              <span className="asignatura-num">{a.preguntas.length} preguntas</span>
            </button>
          ))}
        </div>
      </div>

      <div className="bloque">
        <div className="bloque-cabecera">
          <div className="titulo-paso">
            <span className="paso">2</span>
            <h2>{trimestres ? 'Temas por trimestre' : femenino ? 'Unidades' : 'Temas'}</h2>
          </div>
          <div className="acciones-pequenas">
            <button type="button" className="enlace" onClick={() => marcar(grupos(asig).map((g) => g.id))}>
              {femenino ? 'Todas' : 'Todos'}
            </button>
            <button type="button" className="enlace" onClick={() => marcar([])}>
              {femenino ? 'Ninguna' : 'Ninguno'}
            </button>
          </div>
        </div>
        <div className="temas">{listaGrupos()}</div>
      </div>

      <div className="bloque">
        <div className="titulo-paso">
          <span className="paso">3</span>
          <h2>Ajustes</h2>
        </div>
        <div className="rejilla-opciones">
          <label className="campo">
            <span>Número de preguntas</span>
            <select value={numero} onChange={(e) => onConfig({ ...config, numero: e.target.value })}>
              {opcionesNumero(disponibles).map((v) => (
                <option key={v} value={v}>
                  {v === 'todas' ? `Todas (${disponibles})` : `${v} preguntas`}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Modo</span>
            <select value={config.modo} onChange={(e) => onConfig({ ...config, modo: e.target.value as Config['modo'] })}>
              <option value="practica">Práctica: corrige al momento</option>
              <option value="examen">Examen: corrige al final</option>
            </select>
          </label>
          <label className="campo">
            <span>Penalización por fallo</span>
            <select value={config.penalizacion} onChange={(e) => onConfig({ ...config, penalizacion: e.target.value })}>
              <option value="0">Sin penalización</option>
              <option value="0.3333">Cada fallo resta 1/3 de acierto</option>
              <option value="0.25">Cada fallo resta 1/4 de acierto</option>
            </select>
          </label>
          {config.modo === 'examen' && (
            <label className="campo">
              <span>Tiempo</span>
              <select value={config.tiempo} onChange={(e) => onConfig({ ...config, tiempo: e.target.value })}>
                <option value="0">Sin límite</option>
                <option value="60">1 minuto por pregunta</option>
                <option value="45">45 segundos por pregunta</option>
                <option value="30">30 segundos por pregunta</option>
              </select>
            </label>
          )}
        </div>
      </div>

      <div className="botonera">
        <button type="button" className="boton primario boton-grande con-flecha" disabled={disponibles === 0} onClick={onEmpezar}>
          Empezar
        </button>
        {nFallos > 0 && (
          <button type="button" className="boton boton-grande" onClick={onRepasar}>
            Repasar mis fallos ({nFallos})
          </button>
        )}
      </div>
      {aviso && <p className="aviso">{aviso}</p>}

      {historial.length > 0 && (
        <div className="bloque">
          <div className="bloque-cabecera">
            <h2>Últimos resultados</h2>
            <button type="button" className="enlace" onClick={onBorrarHistorial}>
              Borrar
            </button>
          </div>
          <div className="tabla-envoltura">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Asignatura</th>
                  <th>Modo</th>
                  <th>Preguntas</th>
                  <th>Nota</th>
                </tr>
              </thead>
              <tbody>
                {historial.slice(0, 10).map((h) => (
                  <tr key={h.fecha}>
                    <td>{formatoFecha(h.fecha)}</td>
                    <td>{porId[h.asignatura]?.nombre ?? h.asignatura}</td>
                    <td>{NOMBRE_MODO[h.modo] ?? h.modo}</td>
                    <td>{h.total}</td>
                    <td>
                      <span className={'nota-pastilla ' + (h.nota >= 5 ? 'ok' : 'mal')}>{formatoNota(h.nota)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="nota-suave" style={{ margin: '12px 0 0' }}>
            El historial y los fallos se guardan solo en este navegador.
          </p>
        </div>
      )}
    </section>
  );
}
