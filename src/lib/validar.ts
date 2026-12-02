// Comprobaciones que se hacen al compilar (desde src/pages/index.astro).
// TypeScript ya vigila que cada pregunta apunte a un tema de su archivo; esto mira
// lo que solo se ve con todas las asignaturas juntas. Si algo falla, la compilación
// se para y no se publica una web rota.
import type { Asignatura } from './banco';

export function validar(asignaturas: Asignatura[]): void {
  const errores: string[] = [];

  for (const asig of asignaturas) {
    const temas = new Set<string>();
    for (const t of asig.temas) {
      if (temas.has(t.id)) errores.push(`${asig.id}: el tema ${t.id} está repetido`);
      temas.add(t.id);
    }

    const unidades = new Set<string>();
    for (const u of asig.unidades) {
      if (unidades.has(u.id)) errores.push(`${asig.id}: la unidad ${u.id} está repetida`);
      unidades.add(u.id);
    }

    for (const ev of asig.evaluaciones) {
      for (const id of ev.unidades) {
        if (!unidades.has(id)) errores.push(`${asig.id}: el trimestre "${ev.nombre}" usa la unidad ${id}, que no existe`);
      }
    }

    const ids = new Map<string, string>();
    for (const p of asig.preguntas) {
      const repetida = ids.get(p.id);
      if (repetida) errores.push(`${asig.id}: pregunta repetida: "${p.q}"`);
      ids.set(p.id, p.q);
      if (new Set(p.o).size !== p.o.length) errores.push(`${asig.id}: opciones repetidas en "${p.q}"`);
      if (!p.e.trim()) errores.push(`${asig.id}: falta la explicación de "${p.q}"`);
    }
  }

  if (errores.length) {
    throw new Error('Hay errores en los bancos de preguntas:\n- ' + errores.join('\n- '));
  }
}
