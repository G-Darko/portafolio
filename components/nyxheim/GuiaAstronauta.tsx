"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useNyxheimStore, usePrefersReducedMotion } from "@/lib/nyxheim/useNyxheimStore";
import { useTranslation } from "@/lib/i18n/useTranslation";

/**
 * Guía astronauta de Exordia: el chibi de Gael da la bienvenida y explica
 * el portafolio en un tour guiado. La cámara vuela a cada cuerpo con el
 * store de Nyxheim; la guía cambia de pose y habla en una burbuja con
 * efecto máquina de escribir. Prototipo para revisión de Gael.
 */
interface Paso {
  /** Cuerpo a enfocar; null = vista general del sistema. */
  foco: string | null;
  pose: string;
  titulo: string;
  texto: string;
}

const TOUR: Paso[] = [
  {
    foco: null,
    pose: "saludando",
    titulo: "Bienvenido a Exordia",
    texto:
      "Soy Gael. Este es mi sistema solar: cada planeta es un proyecto, una certificación o una forma de contactarme. Te doy el tour.",
  },
  {
    foco: "base",
    pose: "senalando",
    titulo: "Nyxheim, la estación",
    texto:
      "Aquí estoy yo: Full-Stack y Mobile en Black Sheep Labs. Desde esta estación se coordina todo el sistema.",
  },
  {
    foco: "project-duplica",
    pose: "planeta",
    titulo: "Duplica",
    texto:
      "El planeta con anillos es mi proyecto principal: una plataforma MLM en producción con más de 1,200 usuarios y suscripciones activas. Zermat es su luna, la marca blanca.",
  },
  {
    foco: "sinistra",
    pose: "tablet",
    titulo: "Sinistra",
    texto:
      "La constelación reúne mis tecnologías: Next.js, React Native, Node.js y todo lo que uso para construir productos.",
  },
  {
    foco: "certificaciones",
    pose: "bandera",
    titulo: "Certificaciones",
    texto: "Credenciales de Cisco y CONOCER, verificables. Sin humo.",
  },
  {
    foco: "erebo",
    pose: "impactado",
    titulo: "Erebo",
    texto:
      "Erebo es el viaje en el tiempo: este portafolio ha tenido varias eras, LEGACY, HUD y Exordia. Desde aquí o con el botón Era viajas entre ellas. La información es la misma, cambia el estilo.",
  },
  {
    foco: "contacto",
    pose: "pulgar",
    titulo: "Contacto",
    texto:
      "Y aquí termina el tour: si tienes un proyecto en mente, escríbeme. Contactar es ganar.",
  },
];


/** Explicación del guía para cada cuerpo de Exordia. */
const EXPLICACIONES: Record<string, { pose: string; titulo: string; texto: string }> = {
  base: { pose: "saludando", titulo: "Nyxheim", texto: "Mi estación y mi perfil: Full-Stack y Mobile en Black Sheep Labs, desde Tultitlán para el mundo." },
  "project-black-sync": { pose: "herramienta", titulo: "Black Sync", texto: "El satélite puente entre WhatsApp y el ERP Microsip. Mensajes que se convierten en pedidos sin captura manual." },
  "project-duplica": { pose: "planeta", titulo: "Duplica", texto: "Mi proyecto principal: plataforma MLM en producción, monorepo con API Next y app Expo, aula, comunidad, DupliBot y pagos." },
  "project-zermat": { pose: "estrella", titulo: "Zermat", texto: "La luna de Duplica: su marca blanca para Zermat Internacional, con su propio branding y apps en tiendas." },
  certificaciones: { pose: "bandera", titulo: "Certificaciones", texto: "Credenciales de Cisco y CONOCER EC0160, verificables en el registro oficial." },
  "project-skool": { pose: "tablet", titulo: "Skool", texto: "Plataforma de cursos multi-tenant: roles, programas, certificados, SCORM y reportes." },
  "project-krkn": { pose: "herramienta", titulo: "KRKN WMS", texto: "Gestión de almacén sobre Microsip: layout, rutas de picking e impresión de etiquetas." },
  cv: { pose: "pensando", titulo: "CV", texto: "Mi currículum en una página, listo para descargar en PDF." },
  "project-aerial-depot": { pose: "binoculares", titulo: "Aerial Depot", texto: "Web con Laravel y Vue, con visualización 3D del almacén en Three.js para ubicar productos." },
  "project-yiza": { pose: "cafe", titulo: "YIZA", texto: "E-commerce de mis tiempos en CECyTEM, con su base de datos y panel de control. Aquí empezó todo." },
  contacto: { pose: "pulgar", titulo: "Contacto", texto: "Si tienes un proyecto en mente, escríbeme. Contactar es ganar." },
  "project-rnme": { pose: "saludo-militar", titulo: "Red México Emprende", texto: "Comunidad, eventos con boletos, membresías, cursos y certificados." },
  "project-cpmx": { pose: "tablet", titulo: "CPMX", texto: "API de códigos postales de México con catálogo SEPOMEX y GeoJSON, lista para otros productos." },
  "project-leamsi": { pose: "senalando", titulo: "LEAMSI", texto: "Sitio corporativo freelance en Astro y Tailwind, ligero y rápido." },
  "project-tienko": { pose: "herramienta", titulo: "Tienko", texto: "Gestor de ventas en Java y MySQL: productos, ventas y reportes." },
  "project-postgrados": { pose: "pensando", titulo: "Postgrados UPVM", texto: "Sitio informativo para aspirantes y estudiantes de postgrado de mi universidad." },
  sinistra: { pose: "tablet", titulo: "Sinistra", texto: "La constelación de mis tecnologías. Toca una estrella para ver cada una." },
  erebo: { pose: "impactado", titulo: "Erebo, viaje en el tiempo", texto: "Este portafolio ha tenido varias eras: LEGACY, HUD y Exordia. Viaja entre ellas desde aquí o con el botón Era. Misma información, otro estilo." },
};


const TOUR_EN: { titulo: string; texto: string }[] = [
  { titulo: "Welcome to Exordia", texto: "I am Gael. This is my solar system: every planet is a project, a certification or a way to reach me. Let me show you around." },
  { titulo: "Nyxheim, the station", texto: "This is me: Full-Stack and Mobile at Black Sheep Labs. The whole system is coordinated from this station." },
  { titulo: "Duplica", texto: "The ringed planet is my main project: an MLM platform in production with over 1,200 users and active subscriptions. Zermat is its moon, the white label." },
  { titulo: "Sinistra", texto: "The constellation holds my technologies: Next.js, React Native, Node.js and everything I build products with." },
  { titulo: "Certifications", texto: "Cisco and CONOCER credentials, verifiable. No smoke." },
  { titulo: "Erebo", texto: "Erebo is time travel: this portfolio has had several eras, LEGACY, HUD and Exordia. Travel between them from here or with the Era button. Same information, different style." },
  { titulo: "Contact", texto: "And here the tour ends: if you have a project in mind, write to me. Contact is the win." },
];
const EXPLICACIONES_EN: Record<string, { titulo: string; texto: string }> = {
  base: { titulo: "Nyxheim", texto: "My station and profile: Full-Stack and Mobile at Black Sheep Labs, from Tultitlán to the world." },
  "project-black-sync": { titulo: "Black Sync", texto: "The satellite bridge between WhatsApp and the Microsip ERP. Messages become orders with no manual capture." },
  "project-duplica": { titulo: "Duplica", texto: "My main project: an MLM platform in production, monorepo with a Next API and Expo app, classroom, community, DupliBot and payments." },
  "project-zermat": { titulo: "Zermat", texto: "Duplica's moon: its white label for Zermat Internacional, with its own branding and store apps." },
  certificaciones: { titulo: "Certifications", texto: "Cisco and CONOCER EC0160 credentials, verifiable in the official registry." },
  "project-skool": { titulo: "Skool", texto: "Multi-tenant course platform: roles, programs, certificates, SCORM and reports." },
  "project-krkn": { titulo: "KRKN WMS", texto: "Warehouse management on Microsip: layout, picking routes and label printing." },
  cv: { titulo: "CV", texto: "My one-page résumé, ready to download as PDF." },
  "project-aerial-depot": { titulo: "Aerial Depot", texto: "Laravel and Vue web app with a Three.js 3D warehouse view to locate products." },
  "project-yiza": { titulo: "YIZA", texto: "E-commerce from my CECyTEM days, with its own database and control panel. It all started here." },
  contacto: { titulo: "Contact", texto: "If you have a project in mind, write to me. Contact is the win." },
  "project-rnme": { titulo: "Red México Emprende", texto: "Community, ticketed events, memberships, courses and certificates." },
  "project-cpmx": { titulo: "CPMX", texto: "Mexican postal code API with the SEPOMEX catalog and GeoJSON, ready for other products." },
  "project-leamsi": { titulo: "LEAMSI", texto: "Freelance corporate site in Astro and Tailwind, light and fast." },
  "project-tienko": { titulo: "Tienko", texto: "Sales manager in Java and MySQL: products, sales and reports." },
  "project-postgrados": { titulo: "UPVM Postgraduates", texto: "Informational site for my university's postgraduate applicants and students." },
  sinistra: { titulo: "Sinistra", texto: "The constellation of my technologies. Tap a star to see each one." },
  erebo: { titulo: "Erebo, time travel", texto: "This portfolio has had several eras: LEGACY, HUD and Exordia. Travel between them from here or with the Era button. Same information, different style." },
};
const UI = {
  es: { bienvenida: "Bienvenido a Exordia", intro: "Soy Gael. Cada planeta es un proyecto mío. ¿Te doy el tour?", empezar: "Empezar tour", solo: "Explorar solo", opciones: "Opciones", opcionesGuia: "Opciones de la guía", tour: "Tour de bienvenida", explicacion: "Explicación por planeta", atras: "Atrás", siguiente: "Siguiente", terminar: "Terminar", salir: "Salir", elige: "Elige un planeta y te lo muestro.", idle: "Sigo aquí cuando quieras seguir el tour." },
  en: { bienvenida: "Welcome to Exordia", intro: "I am Gael. Every planet is one of my projects. Want the tour?", empezar: "Start tour", solo: "Explore on my own", opciones: "Options", opcionesGuia: "Guide options", tour: "Welcome tour", explicacion: "Explanation per planet", atras: "Back", siguiente: "Next", terminar: "Finish", salir: "Exit", elige: "Pick a planet and I will show you.", idle: "I am here whenever you want to continue the tour." },
} as const;

const POSES_SUELTAS: Record<string, { pose: string; mensaje: string }> = {
  base: { pose: "saludando", mensaje: "Nyxheim, mi estación." },
  "project-duplica": { pose: "planeta", mensaje: "Duplica, el planeta con anillos." },
  "project-zermat": { pose: "estrella", mensaje: "Zermat, la luna de Duplica." },
  sinistra: { pose: "tablet", mensaje: "Sinistra, mis tecnologías." },
  erebo: { pose: "impactado", mensaje: "Erebo. Mejor no acercarse mucho." },
  contacto: { pose: "pulgar", mensaje: "¿Hablamos de tu proyecto?" },
  certificaciones: { pose: "bandera", mensaje: "Certificaciones verificadas." },
};

function useTypewriter(texto: string, activo: boolean): string {
  const [conteo, setConteo] = useState<{ texto: string; n: number }>({ texto, n: 0 });
  useEffect(() => {
    if (!activo) return;
    let i = 0;
    const timer = setInterval(() => {
      i += 2;
      setConteo({ texto, n: i });
      if (i >= texto.length) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [texto, activo]);
  if (!activo) return texto;
  return texto.slice(0, conteo.texto === texto ? conteo.n : 0);
}


function Interruptor({ etiqueta, activo, onClick }: { etiqueta: string; activo: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center justify-between gap-3 py-1 text-left">
      <span className="font-mono text-xs text-foreground">{etiqueta}</span>
      <span className={`relative h-5 w-9 shrink-0 rounded-full transition ${activo ? "bg-hud-cyan/80" : "bg-muted-foreground/30"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${activo ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

export function GuiaAstronauta() {
  const { locale } = useTranslation();
  const ui = UI[locale === "en" ? "en" : "es"];
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const focus = useNyxheimStore((s) => s.focus);
  const goOverview = useNyxheimStore((s) => s.goOverview);
  const reduced = usePrefersReducedMotion();
  const [visible, setVisible] = useState(true);
  const [paso, setPaso] = useState<number | null>(null);
  const [bienvenida, setBienvenida] = useState(true);
  
  const [menu, setMenu] = useState(false);
  const [prefs, setPrefs] = useState<{ tour: boolean; explicaciones: boolean }>(() => {
    if (typeof window === "undefined") return { tour: true, explicaciones: true };
    try {
      const raw = localStorage.getItem("gdarko-guia-prefs");
      return raw
        ? { tour: true, explicaciones: true, ...JSON.parse(raw) }
        : { tour: true, explicaciones: true };
    } catch {
      return { tour: true, explicaciones: true };
    }
  });
  const cambiarPref = (clave: "tour" | "explicaciones") =>
    setPrefs((prev) => {
      const next = { ...prev, [clave]: !prev[clave] };
      try { localStorage.setItem("gdarko-guia-prefs", JSON.stringify(next)); } catch {}
      if (clave === "tour" && !next.tour) { setPaso(null); setBienvenida(false); }
      return next;
    });
  // Idle: a los 30 s sin cambiar de cuerpo ni de paso, la guía se duerme.
  const claveActividad = `${focusedId ?? "overview"}-${paso ?? "libre"}`;
  const [claveIdle, setClaveIdle] = useState<string | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setClaveIdle(claveActividad), 30000);
    return () => clearTimeout(timer);
  }, [claveActividad]);

  const enTour = paso !== null;
  const actual = enTour ? (locale === "en" ? { ...TOUR[paso], ...TOUR_EN[paso] } : TOUR[paso]) : null;
  const textoVisible = useTypewriter(actual?.texto ?? "", enTour && !reduced);

  if (!visible) {
    return (
      <button type="button" onClick={() => setVisible(true)} aria-label="Mostrar guía"
        className="pointer-events-auto absolute bottom-24 left-3 z-[70] md:bottom-28 md:left-6">
        <img src="/img/guia/saludando.webp" alt="" className="w-12 opacity-80 transition hover:opacity-100 md:w-14" />
      </button>
    );
  }

  const irAPaso = (n: number) => {
    const destino = TOUR[n];
    setPaso(n);
    setBienvenida(false);
    if (destino.foco) focus(destino.foco);
    else goOverview();
  };

  const salirTour = () => {
    setPaso(null);
    setBienvenida(false);
  };

  // Modo bienvenida: guía grande con invitación al tour.
  if (bienvenida && !enTour && prefs.tour && !focusedId) {
    return (
      <div className="pointer-events-none absolute bottom-24 left-3 z-[70] flex items-end gap-3 md:bottom-28 md:left-6">
        <motion.img
          src="/img/guia/saludando.webp"
          alt=""
          initial={{ opacity: 0, y: 24, scale: 0.9 }}
          animate={
            reduced
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 1, y: [0, -10, 0], scale: 1, rotate: [0, -2, 2, 0] }
          }
          transition={
            reduced
              ? { duration: 0.3 }
              : {
                  opacity: { duration: 0.3 },
                  scale: { duration: 0.3 },
                  y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                  rotate: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                }
          }
          className="w-28 drop-shadow-[0_12px_32px_rgba(0,0,0,0.6)] md:w-40"
        />
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.15 }}
          className="pointer-events-auto relative mb-12 max-w-[calc(100vw-8.5rem)] rounded-2xl border border-hud-cyan/30 bg-[#0a0f1e]/95 shadow-[0_16px_48px_rgba(0,0,0,0.65)] p-4 backdrop-blur-xl md:max-w-xs"
        >
          <p className="mb-1 font-mono text-[10px] font-bold tracking-[0.25em] text-hud-cyan uppercase">Gael</p>
          <p className="font-mono text-base font-bold text-foreground">
            {ui.bienvenida}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {ui.intro}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => irAPaso(0)}
              className="rounded-full bg-hud-cyan/90 px-4 py-1.5 font-mono text-xs font-bold text-black transition hover:bg-hud-cyan"
            >
              {ui.empezar}
            </button>
            <button
              type="button"
              onClick={() => setBienvenida(false)}
              className="rounded-full border border-hud-border/60 px-4 py-1.5 font-mono text-xs text-muted-foreground transition hover:text-foreground"
            >
              {ui.solo}
            </button>
            <button type="button" onClick={() => setMenu(!menu)} aria-label={ui.opcionesGuia}
              className="rounded-full border border-hud-border/60 px-3 py-1.5 font-mono text-xs text-muted-foreground transition hover:text-foreground">
              {ui.opciones}
            </button>
          </div>
          {menu && (
            <div className="mt-3 border-t border-hud-border/40 pt-2">
              <Interruptor etiqueta={ui.tour} activo={prefs.tour} onClick={() => cambiarPref("tour")} />
              <Interruptor etiqueta={ui.explicacion} activo={prefs.explicaciones} onClick={() => cambiarPref("explicaciones")} />
            </div>
          )}
          <button
            type="button"
            onClick={() => setVisible(false)}
            aria-label="Ocultar guía"
            className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border border-hud-border/60 bg-hud-bg text-[10px] text-muted-foreground"
          >
            ×
          </button>
        </motion.div>
      </div>
    );
  }

  const guia = enTour
    ? { pose: actual!.pose, mensaje: textoVisible }
    : claveIdle === claveActividad
      ? { pose: "dormido", mensaje: ui.idle }
      : prefs.explicaciones && focusedId && EXPLICACIONES[focusedId]
        ? { pose: EXPLICACIONES[focusedId].pose, mensaje: (locale === "en" ? EXPLICACIONES_EN[focusedId] : EXPLICACIONES[focusedId]).texto }
        : (focusedId && POSES_SUELTAS[focusedId]) || {
          pose: "senalando",
          mensaje: ui.elige,
        };

  return (
    <div className={`pointer-events-none absolute left-3 z-[70] flex items-end gap-2 md:bottom-28 md:left-6 ${focusedId ? "top-28 md:top-auto" : "bottom-24"}`}>
      <motion.img
        key={guia.pose}
        src={`/img/guia/${guia.pose}.webp`}
        alt=""
        initial={{ opacity: 0, scale: 0.85, rotate: -4 }}
        animate={
          reduced
            ? { opacity: 1, scale: 1, rotate: 0 }
            : { opacity: 1, scale: 1, rotate: [0, -2, 2, 0], y: [0, -8, 0] }
        }
        transition={
          reduced
            ? { duration: 0.25 }
            : {
                opacity: { duration: 0.25 },
                scale: { duration: 0.25 },
                rotate: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
                y: { duration: 3.2, repeat: Infinity, ease: "easeInOut" },
              }
        }
        className={`${enTour ? "w-24 md:w-36" : "w-20 md:w-28"} drop-shadow-[0_8px_24px_rgba(0,0,0,0.55)]`}
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={enTour ? `tour-${paso}` : guia.mensaje}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
          className={`pointer-events-auto relative mb-10 rounded-2xl border border-hud-cyan/30 bg-[#0a0f1e]/95 shadow-[0_16px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl ${
            enTour ? "max-w-[16rem] p-4 md:max-w-sm" : "max-w-[13rem] px-3 py-2 md:max-w-[14rem]"
          }`}
        >
          {enTour && (
            <p className="font-mono text-sm font-bold text-hud-cyan">{actual!.titulo}</p>
          )}
          {!enTour && prefs.explicaciones && focusedId && EXPLICACIONES[focusedId] && (
            <p className="font-mono text-sm font-bold text-hud-cyan">{(locale === "en" ? EXPLICACIONES_EN[focusedId] : EXPLICACIONES[focusedId]).titulo}</p>
          )}
          <p
            className={`font-mono leading-relaxed text-foreground ${
              enTour ? "mt-1 text-sm" : "text-xs md:text-sm"
            }`}
          >
            {guia.mensaje}
          </p>
          {enTour && (
            <>
              <div className="mt-3 flex items-center gap-1.5">
                {TOUR.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      i === paso ? "w-5 bg-hud-cyan" : "w-1.5 bg-muted-foreground/40"
                    }`}
                  />
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {paso! > 0 && (
                  <button
                    type="button"
                    onClick={() => irAPaso(paso! - 1)}
                    className="rounded-full border border-hud-border/60 px-3 py-1.5 font-mono text-xs text-muted-foreground transition hover:text-foreground"
                  >
                    {ui.atras}
                  </button>
                )}
                {paso! < TOUR.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => irAPaso(paso! + 1)}
                    className="rounded-full bg-hud-cyan/90 px-4 py-1.5 font-mono text-xs font-bold text-black transition hover:bg-hud-cyan"
                  >
                    {ui.siguiente}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={salirTour}
                    className="rounded-full bg-hud-cyan/90 px-4 py-1.5 font-mono text-xs font-bold text-black transition hover:bg-hud-cyan"
                  >
                    {ui.terminar}
                  </button>
                )}
                <button
                  type="button"
                  onClick={salirTour}
                  className="rounded-full px-3 py-1.5 font-mono text-xs text-muted-foreground transition hover:text-foreground"
                >
                  {ui.salir}
                </button>
              </div>
            </>
          )}
          {!enTour && focusedId === "erebo" && (
            <button type="button"
              onClick={() => window.dispatchEvent(new Event("gdarko:open-era-dial"))}
              className="mt-3 rounded-full bg-[#ffb347]/90 px-4 py-1.5 font-mono text-xs font-bold text-black transition hover:bg-[#ffb347]">
              {locale === "en" ? "Travel in time" : "Viajar en el tiempo"}
            </button>
          )}
          {!enTour && (
            <button type="button" onClick={() => setMenu(!menu)}
              className="mt-2 font-mono text-[11px] text-muted-foreground underline-offset-2 transition hover:text-foreground hover:underline">
              {ui.opcionesGuia}
            </button>
          )}
          {menu && !enTour && (
            <div className="mt-2 border-t border-hud-border/40 pt-2">
              <Interruptor etiqueta={ui.tour} activo={prefs.tour} onClick={() => cambiarPref("tour")} />
              <Interruptor etiqueta={ui.explicacion} activo={prefs.explicaciones} onClick={() => cambiarPref("explicaciones")} />
            </div>
          )}
          {!enTour && (
            <button
              type="button"
              onClick={() => setVisible(false)}
              aria-label="Ocultar guía"
              className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full border border-hud-border/60 bg-hud-bg text-[10px] text-muted-foreground"
            >
              ×
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
