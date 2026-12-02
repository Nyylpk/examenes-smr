// Lógica del examen sin nada de interfaz: barajar, elegir preguntas, contar y poner nota.
import type { PreguntaConId } from './banco';

export const LETRAS = ['A', 'B', 'C', 'D', 'E', 'F'];

const TAMANOS = [10, 20, 30, 40, 50];

/** Pregunta tal y como se muestra en un examen: con sus opciones ya barajadas. */
export interface Item {
  p: PreguntaConId;
  /** orden[pos] = índice en p.o de la opción que se muestra en la posición pos. */
  orden: number[];
  /** Posición en pantalla de la opción correcta. */
  correcta: number;
}

export interface Cuenta {
  aciertos: number;
  fallos: number;
  blancos: number;
  respondidas: number;
  corregidas: number;
}

export type Estado = 'ok' | 'mal' | 'blanco';

/** Baraja de Fisher-Yates: devuelve una copia en orden aleatorio. */
export function barajar<T>(lista: readonly T[]): T[] {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function crearItem(p: PreguntaConId): Item {
  const orden = barajar(p.o.map((_, i) => i));
  return { p, orden, correcta: orden.indexOf(0) };
}

/**
 * Primero las preguntas nunca vistas y luego las que hace más tiempo que salieron.
 * Se baraja antes de ordenar para que los empates queden en orden aleatorio.
 */
export function elegirPreguntas(lista: PreguntaConId[], n: number, turnos: Record<string, number>): PreguntaConId[] {
  const ordenadas = barajar(lista).sort((a, b) => (turnos[a.id] ?? 0) - (turnos[b.id] ?? 0));
  return barajar(ordenadas.slice(0, n));
}

/** Valores del desplegable "Número de preguntas" según cuántas hay disponibles. */
export function opcionesNumero(disponibles: number): string[] {
  return [...TAMANOS.filter((v) => v < disponibles).map(String), 'todas'];
}

/** El valor guardado si sigue siendo válido; si no, 20 o todas. */
export function numeroElegido(guardado: string, disponibles: number): string {
  const opciones = opcionesNumero(disponibles);
  if (opciones.includes(guardado)) return guardado;
  return opciones.includes('20') ? '20' : 'todas';
}

export function estadoItem(item: Item, respuesta: number): Estado {
  if (respuesta === -1) return 'blanco';
  return respuesta === item.correcta ? 'ok' : 'mal';
}

export function contar(items: Item[], respuestas: number[], corregida: boolean[]): Cuenta {
  const c: Cuenta = { aciertos: 0, fallos: 0, blancos: 0, respondidas: 0, corregidas: 0 };
  items.forEach((item, i) => {
    const r = respuestas[i] ?? -1;
    if (r === -1) {
      c.blancos++;
      return;
    }
    c.respondidas++;
    if (r === item.correcta) c.aciertos++;
    else c.fallos++;
    if (corregida[i]) c.corregidas++;
  });
  return c;
}

/** Nota sobre 10 con dos decimales. Cada fallo resta la fracción de acierto indicada; los blancos no restan. */
export function calcularNota(c: Cuenta, total: number, penalizacion: number): number {
  const nota = Math.max(0, ((c.aciertos - c.fallos * penalizacion) / total) * 10);
  return Math.round(nota * 100) / 100;
}

export function formatoNota(n: number): string {
  return n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatoTiempo(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const dos = (x: number) => (x < 10 ? '0' : '') + x;
  return h > 0 ? h + ':' + dos(m) + ':' + dos(ss) : m + ':' + dos(ss);
}

export function formatoFecha(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}
