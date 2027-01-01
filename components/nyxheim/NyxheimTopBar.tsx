"use client";

import { useEffect, useRef, useState } from "react";
import { Briefcase, ChevronRight, Globe } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useLocaleStore } from "@/lib/store/useLocaleStore";
import { useNyxheimStore } from "@/lib/nyxheim/useNyxheimStore";
import { playHUDClick } from "@/lib/audio/audio";
import NyxheimSettings from "@/components/nyxheim/NyxheimSettings";
import { EraSwitcher } from "@/components/eras/EraSwitcher";

/**
 * The only chrome above the world: the system name (Exordia, a button that
 * opens the welcome card), the section navigator for the important
 * destinations (Nyxheim, Sinistra, CV, Contacto, Certificaciones), and the
 * compact settings cluster (palette, language). There is no HUD header
 * anymore: every destination already lives inside the system.
 */
const SECTIONS = [
  { id: "base", labelKey: "base" },
  { id: "sinistra", labelKey: "sinistra" },
  { id: "cv", labelKey: "cv" },
  { id: "contacto", labelKey: "contacto" },
  { id: "certificaciones", labelKey: "certificaciones" },
] as const;

export function NyxheimTopBar() {
  const { t } = useTranslation();
  const { locale, toggleLocale } = useLocaleStore();
  const focus = useNyxheimStore((s) => s.focus);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const overviewOpen = useNyxheimStore((s) => s.overviewOpen);
  const toggleOverview = useNyxheimStore((s) => s.toggleOverview);

  const navRef = useRef<HTMLElement>(null);
  const [navOverflow, setNavOverflow] = useState(false);
  const [navAtEnd, setNavAtEnd] = useState(true);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setNavOverflow(max > 8);
      setNavAtEnd(el.scrollLeft >= max - 8);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const sectionLabel = (id: string): string => {
    switch (id) {
      case "base":
        return t.nyxheim.base;
      case "sinistra":
        return t.nyxheim.sinistra;
      case "cv":
        return "CV";
      case "contacto":
        return t.header.contact;
      case "certificaciones":
        return t.header.certifications;
      default:
        return id;
    }
  };

  return (
    <header
      className="pointer-events-none absolute inset-x-0 top-0 z-[90] px-3 pt-3 md:px-6"
      style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
    >
      <div className="flex flex-wrap items-center gap-2">
        {/* System name: the welcome card is born closed and opens here.
            The store plays the open/close cue — no extra tick here. */}
        <button
          type="button"
          onClick={() => {
            toggleOverview();
          }}
          id="exordia-welcome-toggle"
          aria-expanded={overviewOpen}
          aria-label={`${t.nyxheim.systemName}, ${t.nyxheim.systemSubtitle}, ${overviewOpen ? t.nyxheim.closeWelcome : t.nyxheim.openWelcome}`}
          title={overviewOpen ? t.nyxheim.closeWelcome : t.nyxheim.openWelcome}
          className="hud-focus-ring pointer-events-auto flex min-h-11 items-center gap-2 rounded-xl border border-hud-border/60 bg-hud-bg/60 px-3 py-2 backdrop-blur-xl transition-colors hover:border-hud-cyan/50"
        >
          <span
            aria-hidden
            className="h-2.5 w-2.5 rounded-full bg-[#ffb347]"
            style={{ boxShadow: "0 0 10px #ffb347" }}
          />
          <span className="font-mono text-sm font-bold tracking-[0.22em] text-foreground md:text-base">
            {t.nyxheim.systemName}
          </span>
          <span className="hidden font-mono text-xs text-muted-foreground sm:block">
            {t.nyxheim.systemSubtitle}
          </span>
        </button>

        {/* Section navigator. On a phone the row scrolls; a chevron and a
            short edge fade say so, instead of dissolving the last label. */}
        <div className="relative order-3 w-full min-w-0 md:order-2 md:w-auto md:flex-1">
          <nav
            ref={navRef}
            aria-label={t.nyxheim.sections}
            className="flex snap-x gap-1.5 overflow-x-auto px-0.5 pb-1 max-md:pr-11 md:justify-center md:overflow-visible md:pb-0"
            style={{ scrollbarWidth: "none" }}
          >
            {SECTIONS.map(({ id }) => {
              const active = focusedId === id;
              // Header CV goes to the real CV page. The CV satellite and
              // its dock chip inside Exordia keep opening the CV panel.
              if (id === "cv") {
                return (
                  <Link
                    key={id}
                    href="/cv/"
                    className="hud-focus-ring pointer-events-auto inline-flex min-h-11 shrink-0 snap-start items-center justify-center rounded-full border border-hud-border/60 bg-hud-bg/60 px-3 py-2 font-mono text-xs leading-none font-bold tracking-wide whitespace-nowrap text-muted-foreground backdrop-blur-xl transition-colors hover:border-hud-cyan/50 hover:text-foreground md:text-sm"
                  >
                    {sectionLabel(id)}
                  </Link>
                );
              }
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    focus(id);
                  }}
                  aria-current={active ? "page" : undefined}
                  className={`hud-focus-ring pointer-events-auto inline-flex min-h-11 shrink-0 snap-start items-center justify-center rounded-full border px-3 py-2 font-mono text-xs leading-none font-bold tracking-wide whitespace-nowrap backdrop-blur-xl transition-colors md:text-sm ${
                    active
                      ? "border-hud-cyan/70 bg-hud-cyan/15 text-hud-cyan"
                      : "border-hud-border/60 bg-hud-bg/60 text-muted-foreground hover:border-hud-cyan/50 hover:text-foreground"
                  }`}
                >
                  {sectionLabel(id)}
                </button>
              );
            })}
          </nav>
          {navOverflow && !navAtEnd && (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-[#05070d] via-[#05070d]/80 to-transparent md:hidden"
              />
              <button
                type="button"
                aria-label={t.nyxheim.scrollSections}
                onClick={() => navRef.current?.scrollBy({ left: 148, behavior: "smooth" })}
                className="hud-focus-ring pointer-events-auto absolute top-1/2 right-0 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full border border-hud-border/70 bg-hud-bg/90 text-foreground md:hidden"
              >
                <ChevronRight size={16} aria-hidden />
              </button>
            </>
          )}
        </div>

        {/* Settings: palette + sound + labels, in one popover. No theme
            toggle: dark is the only mode. */}
        <div className="pointer-events-auto order-2 ml-auto flex items-center gap-1 md:order-3 md:ml-0">
          {/* Era switcher (Ronda 7): travel to another era of the portfolio. */}
          <Link
            href="/reclutador"
            onClick={() => { try { localStorage.setItem("gdarko-mode", "reclutador"); } catch {} }}
            className="flex h-11 items-center gap-1.5 rounded px-2 font-mono text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            title={locale === "en" ? "Quick view for recruiters" : "Vista rápida para reclutadores"}
            aria-label={locale === "en" ? "Quick view" : "Vista rápida"}
          >
            <Briefcase size={16} aria-hidden />
            <span className="hidden sm:inline">{locale === "en" ? "Quick view" : "Vista rápida"}</span>
          </Link>
          <EraSwitcher currentEra="exordia" variant="topbar" />
          <NyxheimSettings />
          <button
            type="button"
            onClick={() => {
              playHUDClick();
              toggleLocale();
            }}
            className="flex h-11 items-center justify-center rounded px-2 font-mono text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground md:text-base"
            title={t.nyxheim.toggleLanguage}
            aria-label={`${locale.toUpperCase()}, ${t.nyxheim.toggleLanguage}`}
          >
            <Globe size={14} className="mr-1" aria-hidden />
            {locale.toUpperCase()}
          </button>
        </div>
      </div>
    </header>
  );
}
