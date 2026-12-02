// Lo que se guarda en el navegador (localStorage): configuración, historial, fallos y preguntas vistas.
// Las claves son las mismas que en la versión anterior, así nadie pierde sus datos.

export const CLAVES = {
  historial: 'smr.v1.historial',
  fallos: 'smr.v1.fallos',
  config: 'smr.v1.config',
  vistas: 'smr.v1.vistas',
  tema: 'smr.v1.tema',
} as const;

export type Modo = 'practica' | 'examen' | 'repaso';

export interface Config {
  asignatura: string | null;
  /** Temas marcados por asignatura (asignaturas sin unidades). */
  temas: Record<string, string[]>;
  /** Unidades marcadas por asignatura. */
  unidades: Record<string, string[]>;
  numero: string;
  modo: 'practica' | 'examen';
  penalizacion: string;
  tiempo: string;
}

export interface EntradaHistorial {
  fecha: string;
  asignatura: string;
  modo: Modo;
  total: number;
  nota: number;
  aciertos: number;
  fallos: number;
  blancos: number;
}

/** Veces que se ha fallado cada pregunta (por id). Acertarla resta uno. */
export type Fallos = Record<string, number>;

/** Cada pregunta mostrada guarda un turno creciente; 0 = nunca vista. */
interface Vistas {
  turno: number;
  p: Record<string, number>;
}

export function leer<T>(clave: string, porDefecto: T): T {
  try {
    const v = localStorage.getItem(clave);
    return v ? (JSON.parse(v) as T) : porDefecto;
  } catch {
    return porDefecto;
  }
}

export function guardar(clave: string, valor: unknown): void {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Navegador sin almacenamiento (modo privado estricto): la web funciona igual, sin recordar nada.
  }
}

export function cargarConfig(asignaturaPorDefecto: string | null): Config {
  return {
    asignatura: asignaturaPorDefecto,
    temas: {},
    unidades: {},
    numero: '20',
    modo: 'practica',
    penalizacion: '0',
    tiempo: '0',
    ...leer<Partial<Config>>(CLAVES.config, {}),
  };
}

export function marcarVista(id: string): void {
  const vistas = leer<Vistas>(CLAVES.vistas, { turno: 0, p: {} });
  vistas.turno += 1;
  vistas.p[id] = vistas.turno;
  guardar(CLAVES.vistas, vistas);
}

export function turnosVistos(): Record<string, number> {
  return leer<Vistas>(CLAVES.vistas, { turno: 0, p: {} }).p;
}

/** Apunta un acierto o un fallo de una pregunta y devuelve los fallos actualizados. */
export function registrarFallo(id: string, acertada: boolean): Fallos {
  const fallos = leer<Fallos>(CLAVES.fallos, {});
  const actual = fallos[id] ?? 0;
  if (acertada) {
    if (actual > 1) fallos[id] = actual - 1;
    else delete fallos[id];
  } else {
    fallos[id] = actual + 1;
  }
  guardar(CLAVES.fallos, fallos);
  return fallos;
}
