// Componente principal: guarda el estado de la aplicación y decide qué pantalla se ve.
import { useEffect, useRef, useState } from 'react';
import {
  asignaturas,
  porId,
  porTrimestres,
  porUnidades,
  preguntasDisponibles,
  type PreguntaConId,
} from '../lib/banco';
import {
  CLAVES,
  cargarConfig,
  guardar,
  leer,
  marcarVista,
  registrarFallo,
  turnosVistos,
  type Config,
  type EntradaHistorial,
  type Fallos,
  type Modo,
} from '../lib/almacen';
import {
  barajar,
  calcularNota,
  contar,
  crearItem,
  elegirPreguntas,
  estadoItem,
  numeroElegido,
  type Cuenta,
  type Item,
} from '../lib/examen';
import Inicio from './Inicio';
import Examen from './Examen';
import Resultado from './Resultado';

/** Un examen en curso (o recién terminado). */
export interface Test {
  asigId: string;
  items: Item[];
  /** Posición elegida en cada pregunta; -1 = en blanco. */
  respuestas: number[];
  /** En modo práctica, si cada pregunta ya se corrigió. */
  corregida: boolean[];
  actual: number;
  modo: Modo;
  penalizacion: number;
  /** Tiempo total en milisegundos; 0 = sin límite. */
  limite: number;
  inicio: number;
  titulo: string;
  /** De dónde salió, para "Otro examen igual". */
  origen: 'config' | 'fallos';
}

export interface DatosResultado {
  cuenta: Cuenta;
  nota: number;
  duracion: number;
  porTiempo: boolean;
}

interface OpcionesTest {
  modo: Modo;
  penalizacion: number;
  segundos: number;
  titulo: string;
  origen: Test['origen'];
}

type Pantalla = 'inicio' | 'test' | 'resultado';

/** Copia de una lista con un elemento cambiado (en React el estado no se modifica, se sustituye). */
function cambiar<T>(lista: T[], i: number, valor: T): T[] {
  const copia = lista.slice();
  copia[i] = valor;
  return copia;
}

export default function App() {
  const [config, setConfig] = useState<Config>(() => {
    const c = cargarConfig(asignaturas[0]?.id ?? null);
    if (!c.asignatura || !porId[c.asignatura]) c.asignatura = asignaturas[0]?.id ?? null;
    return c;
  });
  const [historial, setHistorial] = useState<EntradaHistorial[]>(() => leer(CLAVES.historial, []));
  const [fallos, setFallos] = useState<Fallos>(() => leer(CLAVES.fallos, {}));
  const [pantalla, setPantalla] = useState<Pantalla>('inicio');
  const [test, setTest] = useState<Test | null>(null);
  const [resultado, setResultado] = useState<DatosResultado | null>(null);
  const [aviso, setAviso] = useState('');
  const [ahora, setAhora] = useState(() => Date.now());
  const vistasMarcadas = useRef(new Set<string>());

  const asig = porId[config.asignatura ?? ''] ?? asignaturas[0]!;

  // Guarda la configuración y tiñe la web del color de la asignatura elegida.
  useEffect(() => {
    guardar(CLAVES.config, config);
    document.documentElement.setAttribute('data-asig', asig.id);
  }, [config, asig.id]);

  // Al cambiar de pantalla, se vuelve arriba del todo.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pantalla]);

  // ---------- Empezar un examen ----------

  function iniciarTest(preguntas: PreguntaConId[], o: OpcionesTest) {
    const inicio = Date.now();
    setTest({
      asigId: asig.id,
      items: preguntas.map(crearItem),
      respuestas: preguntas.map(() => -1),
      corregida: preguntas.map(() => false),
      actual: 0,
      modo: o.modo,
      penalizacion: o.penalizacion,
      limite: o.segundos > 0 ? o.segundos * preguntas.length * 1000 : 0,
      inicio,
      titulo: o.titulo,
      origen: o.origen,
    });
    setAhora(inicio);
    setResultado(null);
    setPantalla('test');
  }

  function empezarDesdeConfig() {
    const disponibles = preguntasDisponibles(asig, config);
    if (disponibles.length === 0) {
      setAviso('Marca al menos ' + (porUnidades(asig) && !porTrimestres(asig) ? 'una unidad' : 'un tema') + ' para poder empezar.');
      return;
    }
    const elegido = numeroElegido(config.numero, disponibles.length);
    const n = elegido === 'todas' ? disponibles.length : parseInt(elegido, 10);
    const esExamen = config.modo === 'examen';
    iniciarTest(elegirPreguntas(disponibles, n, turnosVistos()), {
      modo: config.modo,
      penalizacion: parseFloat(config.penalizacion) || 0,
      segundos: esExamen ? parseInt(config.tiempo, 10) || 0 : 0,
      titulo: asig.nombre + ' · ' + (esExamen ? 'Examen' : 'Práctica'),
      origen: 'config',
    });
  }

  function repasarFallos() {
    const actuales = leer<Fallos>(CLAVES.fallos, {});
    const lista = asig.preguntas.filter((p) => (actuales[p.id] ?? 0) > 0);
    if (lista.length === 0) return;
    iniciarTest(barajar(lista), {
      modo: 'repaso',
      penalizacion: 0,
      segundos: 0,
      titulo: asig.nombre + ' · Repaso de fallos',
      origen: 'fallos',
    });
  }

  // ---------- Durante el examen ----------

  const inmediata = test ? test.modo !== 'examen' : false;

  function responder(pos: number) {
    if (!test) return;
    const i = test.actual;
    const item = test.items[i];
    if (!item || pos < 0 || pos >= item.orden.length) return;
    if (inmediata) {
      if (test.corregida[i]) return;
      setFallos(registrarFallo(item.p.id, pos === item.correcta));
      setTest({ ...test, respuestas: cambiar(test.respuestas, i, pos), corregida: cambiar(test.corregida, i, true) });
    } else {
      // En modo examen, pulsar otra vez la misma opción la deja en blanco.
      setTest({ ...test, respuestas: cambiar(test.respuestas, i, test.respuestas[i] === pos ? -1 : pos) });
    }
  }

  function siguiente() {
    if (!test) return;
    const ultima = test.actual === test.items.length - 1;
    if (inmediata) {
      if (!test.corregida[test.actual]) return;
      if (ultima) {
        finalizar(false);
        return;
      }
    } else if (ultima) {
      return;
    }
    setTest({ ...test, actual: test.actual + 1 });
  }

  function anterior() {
    if (!test || inmediata || test.actual === 0) return;
    setTest({ ...test, actual: test.actual - 1 });
  }

  function irA(i: number) {
    if (test) setTest({ ...test, actual: i });
  }

  function entregar() {
    if (!test) return;
    const c = contar(test.items, test.respuestas, test.corregida);
    if (inmediata) {
      const pendientes = test.items.length - c.corregidas;
      if (pendientes > 0 && !confirm('Quedan ' + pendientes + ' preguntas sin responder. ¿Terminar ahora? Contarán como en blanco.')) return;
    } else if (c.blancos > 0) {
      if (!confirm('Tienes ' + c.blancos + ' preguntas sin responder. ¿Entregar el examen igualmente?')) return;
    } else if (!confirm('¿Entregar el examen?')) {
      return;
    }
    finalizar(false);
  }

  function finalizar(porTiempo: boolean) {
    if (!test) return;
    let duracion = Date.now() - test.inicio;
    if (test.limite > 0) duracion = Math.min(duracion, test.limite);

    // En modo examen los fallos se apuntan al entregar (en práctica, al responder cada una).
    if (test.modo === 'examen') {
      let actualizados = fallos;
      test.items.forEach((item, i) => {
        const r = test.respuestas[i] ?? -1;
        if (r !== -1) actualizados = registrarFallo(item.p.id, r === item.correcta);
      });
      setFallos(actualizados);
    }

    const cuenta = contar(test.items, test.respuestas, test.corregida);
    const nota = calcularNota(cuenta, test.items.length, test.penalizacion);
    const entrada: EntradaHistorial = {
      fecha: new Date().toISOString(),
      asignatura: test.asigId,
      modo: test.modo,
      total: test.items.length,
      nota,
      aciertos: cuenta.aciertos,
      fallos: cuenta.fallos,
      blancos: cuenta.blancos,
    };
    const nuevo = [entrada, ...leer<EntradaHistorial[]>(CLAVES.historial, [])].slice(0, 50);
    guardar(CLAVES.historial, nuevo);
    setHistorial(nuevo);
    setResultado({ cuenta, nota, duracion, porTiempo });
    setPantalla('resultado');
  }

  function volverAlInicio(preguntar: boolean) {
    if (preguntar && pantalla === 'test' && !confirm('¿Salir? Se perderá el progreso de este examen.')) return;
    setTest(null);
    setResultado(null);
    setPantalla('inicio');
  }

  // ---------- Después del examen ----------

  function repetirFalladas() {
    if (!test) return;
    const lista = test.items.filter((item, i) => estadoItem(item, test.respuestas[i] ?? -1) !== 'ok').map((item) => item.p);
    if (lista.length === 0) return;
    iniciarTest(barajar(lista), {
      modo: test.modo === 'examen' ? 'practica' : test.modo,
      penalizacion: 0,
      segundos: 0,
      titulo: asig.nombre + ' · Repetir falladas',
      origen: test.origen,
    });
  }

  function otroIgual() {
    if (test?.origen === 'fallos') repasarFallos();
    else empezarDesdeConfig();
  }

  // ---------- Efectos mientras hay un examen en pantalla ----------

  // Reloj: se actualiza cuatro veces por segundo si el examen tiene tiempo límite.
  useEffect(() => {
    if (pantalla !== 'test' || !test || test.limite === 0) return;
    const id = setInterval(() => setAhora(Date.now()), 250);
    return () => clearInterval(id);
  }, [pantalla, test?.inicio, test?.limite]);

  // Si se acaba el tiempo, se entrega solo.
  useEffect(() => {
    if (pantalla === 'test' && test && test.limite > 0 && ahora - test.inicio >= test.limite) finalizar(true);
  }, [ahora]);

  // Cada pregunta mostrada se apunta como vista, para que la próxima vez salgan antes las demás.
  useEffect(() => {
    if (pantalla !== 'test' || !test) return;
    const item = test.items[test.actual];
    const clave = test.inicio + ':' + test.actual;
    if (item && !vistasMarcadas.current.has(clave)) {
      vistasMarcadas.current.add(clave);
      marcarVista(item.p.id);
    }
  }, [pantalla, test?.inicio, test?.actual]);

  // Atajos de teclado: 1–6 o A–F para responder, Intro para seguir, flechas para moverse.
  useEffect(() => {
    if (pantalla !== 'test') return;
    function alPulsar(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const etiqueta = (e.target as HTMLElement | null)?.tagName ?? '';
      if (etiqueta === 'SELECT' || etiqueta === 'INPUT' || etiqueta === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      let pos = -1;
      if (k.length === 1 && k >= '1' && k <= '6') pos = k.charCodeAt(0) - 49;
      else if (k.length === 1 && k >= 'a' && k <= 'f') pos = k.charCodeAt(0) - 97;
      if (pos !== -1) {
        e.preventDefault();
        responder(pos);
      } else if (k === 'enter') {
        e.preventDefault();
        siguiente();
      } else if (k === 'arrowright' && !inmediata) {
        siguiente();
      } else if (k === 'arrowleft') {
        anterior();
      }
    }
    document.addEventListener('keydown', alPulsar);
    return () => document.removeEventListener('keydown', alPulsar);
  });

  // Aviso del navegador si se intenta cerrar la pestaña a mitad de examen.
  useEffect(() => {
    if (pantalla !== 'test') return;
    function alSalir(e: BeforeUnloadEvent) {
      e.preventDefault();
    }
    window.addEventListener('beforeunload', alSalir);
    return () => window.removeEventListener('beforeunload', alSalir);
  }, [pantalla]);

  // El logo de la cabecera (que es de Astro, fuera de React) lleva al inicio.
  useEffect(() => {
    const enlace = document.getElementById('ir-inicio');
    if (!enlace) return;
    function alPulsar(e: Event) {
      e.preventDefault();
      volverAlInicio(true);
    }
    enlace.addEventListener('click', alPulsar);
    return () => enlace.removeEventListener('click', alPulsar);
  });

  // ---------- Pantallas ----------

  if (pantalla === 'test' && test) {
    return (
      <Examen
        test={test}
        asig={porId[test.asigId] ?? asig}
        ahora={ahora}
        onResponder={responder}
        onSiguiente={siguiente}
        onAnterior={anterior}
        onIr={irA}
        onEntregar={entregar}
        onSalir={() => volverAlInicio(true)}
      />
    );
  }

  if (pantalla === 'resultado' && test && resultado) {
    return (
      <Resultado
        test={test}
        asig={porId[test.asigId] ?? asig}
        datos={resultado}
        onRepetirFalladas={repetirFalladas}
        onOtro={otroIgual}
        onInicio={() => volverAlInicio(false)}
      />
    );
  }

  return (
    <Inicio
      asig={asig}
      config={config}
      onConfig={(c) => {
        setConfig(c);
        setAviso('');
      }}
      fallos={fallos}
      historial={historial}
      aviso={aviso}
      onEmpezar={empezarDesdeConfig}
      onRepasar={repasarFallos}
      onBorrarHistorial={() => {
        if (!confirm('¿Borrar el historial de resultados?')) return;
        guardar(CLAVES.historial, []);
        setHistorial([]);
      }}
    />
  );
}
