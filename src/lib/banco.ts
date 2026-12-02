// Junta los archivos de src/data en asignaturas y da las funciones para consultarlas.
import type { Evaluacion, Parte, Pregunta, Tema, Unidad } from './tipos';
import type { Config } from './almacen';

import redesUt1 from '../data/redes-ut1';
import redesUt2 from '../data/redes-ut2';
import soU1 from '../data/so-u1';
import soU2 from '../data/so-u2';
import soU3 from '../data/so-u3';
import montajeT1 from '../data/montaje-t1';
import montajeT2 from '../data/montaje-t2';
import montajeT3 from '../data/montaje-t3';
import montajeT4 from '../data/montaje-t4';
import montajeT5 from '../data/montaje-t5';
import montajeT6 from '../data/montaje-t6';
import montajeT7 from '../data/montaje-t7';
import montajeT8 from '../data/montaje-t8';
import montajeT9 from '../data/montaje-t9';
import ipeT1 from '../data/ipe-t1';
import ipeT2 from '../data/ipe-t2';
import ipeT3 from '../data/ipe-t3';
import ipeT4 from '../data/ipe-t4';

/** En este orden salen las asignaturas y sus unidades en la web. */
const partes: Parte[] = [
  redesUt1, redesUt2,
  soU1, soU2, soU3,
  montajeT1, montajeT2, montajeT3, montajeT4, montajeT5, montajeT6, montajeT7, montajeT8, montajeT9,
  ipeT1, ipeT2, ipeT3, ipeT4,
];

export interface PreguntaConId extends Pregunta {
  /** Identificador estable, para recordar fallos y vistas entre visitas. */
  id: string;
}

export interface Asignatura {
  id: string;
  nombre: string;
  unidades: Unidad[];
  evaluaciones: Evaluacion[];
  temas: Tema[];
  preguntas: PreguntaConId[];
  temaPorId: Record<string, Tema>;
  unidadPorId: Record<string, Unidad>;
}

/** Lo que se elige en la lista de la pantalla de inicio: una unidad o un tema. */
export interface Grupo {
  id: string;
  ap: string;
  nombre: string;
}

/** Huella corta de un texto (FNV-1a). Es la misma que usaba la versión anterior, así se conservan los fallos guardados. */
export function hash(texto: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Las partes con el mismo id se juntan en una sola asignatura. */
function juntar(lista: Parte[]): Asignatura[] {
  const resultado: Asignatura[] = [];
  for (const parte of lista) {
    let asig = resultado.find((a) => a.id === parte.id);
    if (!asig) {
      asig = {
        id: parte.id,
        nombre: parte.nombre ?? parte.id,
        unidades: [],
        evaluaciones: [],
        temas: [],
        preguntas: [],
        temaPorId: {},
        unidadPorId: {},
      };
      resultado.push(asig);
    }
    if (parte.nombre) asig.nombre = parte.nombre;
    asig.unidades.push(...(parte.unidades ?? []));
    asig.evaluaciones.push(...(parte.evaluaciones ?? []));
    asig.temas.push(...(parte.temas ?? []));
    for (const p of parte.preguntas ?? []) {
      asig.preguntas.push({ ...p, id: asig.id + '-' + hash(p.q + '|' + p.o[0]) });
    }
  }
  for (const asig of resultado) {
    for (const t of asig.temas) asig.temaPorId[t.id] = t;
    for (const u of asig.unidades) asig.unidadPorId[u.id] = u;
  }
  return resultado;
}

export const asignaturas: Asignatura[] = juntar(partes);

export const porId: Record<string, Asignatura> = Object.fromEntries(asignaturas.map((a) => [a.id, a]));

/** Las asignaturas con unidades se eligen por unidad; las demás, por tema. */
export function porUnidades(asig: Asignatura): boolean {
  return asig.unidades.length > 0;
}

/** Asignaturas cuyas unidades son temas de un libro repartidos en trimestres (Montaje). */
export function porTrimestres(asig: Asignatura): boolean {
  return porUnidades(asig) && asig.evaluaciones.length > 0;
}

export function grupos(asig: Asignatura): Grupo[] {
  return porUnidades(asig) ? asig.unidades : asig.temas;
}

export function grupoDe(asig: Asignatura, p: Pregunta): string {
  return porUnidades(asig) ? asig.temaPorId[p.t]?.u ?? '' : p.t;
}

/** Con una sola unidad se muestra su nombre completo; con varias, la lista. */
export function subtitulo(asig: Asignatura): string {
  if (!porUnidades(asig)) return asig.temas.length + ' temas';
  const [primera] = asig.unidades;
  if (asig.unidades.length === 1 && primera) return primera.ap + ' · ' + primera.nombre;
  if (porTrimestres(asig)) return asig.unidades.map((u) => u.corto).join(' · ');
  return asig.unidades.map((u) => u.ap).join(' · ');
}

export function etiquetaTema(asig: Asignatura, t: Tema): string {
  const u = asig.unidadPorId[t.u];
  return (u ? u.corto + ' · ' : '') + t.ap + ' · ' + t.nombre;
}

/** Grupos marcados en la configuración (si nunca se tocó, todos). */
export function gruposSeleccionados(asig: Asignatura, config: Config): string[] {
  const ids = grupos(asig).map((g) => g.id);
  const guardados = (porUnidades(asig) ? config.unidades : config.temas)[asig.id];
  if (!Array.isArray(guardados)) return ids;
  return guardados.filter((id) => ids.includes(id));
}

/** Devuelve la configuración con otros grupos marcados para esa asignatura. */
export function conGrupos(config: Config, asig: Asignatura, ids: string[]): Config {
  const clave = porUnidades(asig) ? 'unidades' : 'temas';
  return { ...config, [clave]: { ...config[clave], [asig.id]: ids } };
}

export function preguntasDisponibles(asig: Asignatura, config: Config): PreguntaConId[] {
  const sel = gruposSeleccionados(asig, config);
  return asig.preguntas.filter((p) => sel.includes(grupoDe(asig, p)));
}
