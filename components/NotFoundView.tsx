"use client";

import Link from "next/link";
import { CV_PATH } from "@/lib/data/profile";
import { useTranslation } from "@/lib/i18n/useTranslation";

/** 404 in Exordia language: lost astronaut, orbit rings, starfield. */
export default function NotFoundView() {
  const { t } = useTranslation();
  const copy = t.notFound;

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#05070d] px-4 text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 12% 22%, #fff 50%, transparent 51%), radial-gradient(1.5px 1.5px at 78% 14%, #cfe8ff 50%, transparent 51%), radial-gradient(1px 1px at 34% 68%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 88% 58%, #fff 50%, transparent 51%), radial-gradient(1.5px 1.5px at 58% 84%, #ffe8a3 50%, transparent 51%), radial-gradient(1px 1px at 6% 86%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 44% 10%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 95% 88%, #cfe8ff 50%, transparent 51%)",
        }}
      />
      <div aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="size-[34rem] rounded-full border border-white/10" />
        <div className="absolute inset-16 rounded-full border border-white/5" />
        <div className="absolute inset-32 rounded-full border border-dashed border-white/10" />
      </div>

      <div className="relative flex w-full max-w-lg flex-col items-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/img/guia/binoculares.webp"
          alt=""
          className="w-36 drop-shadow-[0_16px_40px_rgba(0,0,0,0.7)] md:w-44"
        />
        <p className="mt-2 font-mono text-xs font-bold tracking-[0.3em] text-hud-cyan uppercase">
          Exordia
        </p>
        <h1 className="mt-2 font-mono text-6xl font-bold tracking-tight text-white md:text-7xl">
          {copy.code}
        </h1>
        <p className="mt-2 text-xl font-bold text-white">{copy.title}</p>
        <p className="mt-3 max-w-sm text-base leading-relaxed text-muted-foreground">
          {copy.body}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full bg-hud-cyan px-5 py-2.5 font-mono text-sm font-bold text-[#0b1020] transition hover:brightness-110"
          >
            {copy.home}
          </Link>
          <Link
            href={CV_PATH}
            className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-5 py-2.5 font-mono text-sm font-bold text-white transition hover:bg-white/10"
          >
            {copy.cv}
          </Link>
        </div>
      </div>
    </div>
  );
}
