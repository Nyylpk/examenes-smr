// Tipos de los bancos de preguntas (los archivos de src/data).

export interface Unidad<U extends string = string> {
  id: U;
  corto: string;
  ap: string;
  nombre: string;
}

export interface Tema<T extends string = string, U extends string = string> {
  id: T;
  u: U;
  nombre: string;
  ap: string;
}

/** Una pregunta. La opción correcta es siempre la primera (o[0]); la app las baraja al mostrarlas. */
export interface Pregunta<T extends string = string> {
  t: T;
  q: string;
  o: [string, string, string, string];
  e: string;
}

/** Trimestre de una asignatura que se elige por trimestres (Montaje). */
export interface Evaluacion {
  id: string;
  nombre: string;
  unidades: string[];
}

/** Lo que exporta cada archivo de src/data: un trozo de asignatura (una unidad o un tema del libro). */
export interface Parte {
  id: string;
  nombre?: string;
  unidades?: Unidad[];
  evaluaciones?: Evaluacion[];
  temas?: Tema[];
  preguntas?: Pregunta[];
}

/**
 * Define un trozo de asignatura. Los tipos genéricos hacen que TypeScript compruebe
 * al compilar que cada pregunta apunta a un tema de este archivo (t) y cada tema
 * a una unidad de este archivo (u): una errata en un id da error y no se publica.
 */
export function parte<const T extends string, const U extends string>(datos: {
  id: string;
  nombre?: string;
  unidades?: Unidad<U>[];
  evaluaciones?: Evaluacion[];
  temas?: Tema<T, NoInfer<U>>[];
  preguntas?: Pregunta<NoInfer<T>>[];
}): Parte {
  return datos;
}
