"use client";

import { useState, useCallback, useMemo } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { asset } from "@/lib/asset";
import { useTranslation } from "@/lib/i18n/useTranslation";

interface MissionMediaViewerProps {
  images: string[];
  video?: string;
  title: string;
}

function resolveSrc(src: string): string {
  if (/^(https?:)?\/\//.test(src) || src.startsWith("data:")) return src;
  return asset(src);
}

function isEmbedVideo(src: string): boolean {
  return /youtube\.com|youtu\.be|vimeo\.com|player\./i.test(src);
}

function isFileVideo(src: string): boolean {
  return /\.(webm|mp4|ogg)(\?|$)/i.test(src) || src.startsWith("/video/");
}

export default function MissionMediaViewer({
  images,
  video,
  title,
}: MissionMediaViewerProps) {
  const { t } = useTranslation();
  const slides = useMemo(
    () =>
      video
        ? [
            {
              type: "video" as const,
              src: isFileVideo(video) ? resolveSrc(video) : video,
              embed: isEmbedVideo(video),
            },
            ...images.map((src) => ({
              type: "image" as const,
              src: resolveSrc(src),
              embed: false,
            })),
          ]
        : images.map((src) => ({
            type: "image" as const,
            src: resolveSrc(src),
            embed: false,
          })),
    [images, video]
  );

  const [index, setIndex] = useState(0);
  const count = slides.length;

  const go = useCallback(
    (next: number) => {
      if (count === 0) return;
      setIndex((next + count) % count);
    },
    [count]
  );

  if (count === 0) return null;

  const current = slides[index];

  return (
    <div className="space-y-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-hud-border bg-card">
        {current.type === "video" ? (
          current.embed ? (
            <iframe
              src={current.src}
              title={`${title} demo`}
              className="h-full w-full"
              loading="lazy"
              allowFullScreen
            />
          ) : (
            <video
              src={current.src}
              title={`${title} demo`}
              className="h-full w-full object-contain bg-hud-bg/40"
              controls
              playsInline
              preload="none"
            />
          )
        ) : (
          <Image src={current.src} alt={title} fill className="object-contain bg-hud-bg/40" unoptimized />
        )}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-hud-border/60 bg-hud-bg/80 text-hud-cyan backdrop-blur-sm transition-colors hover:bg-hud-cyan/10"
              aria-label={t.nyxheim.prevSlide}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-hud-border/60 bg-hud-bg/80 text-hud-cyan backdrop-blur-sm transition-colors hover:bg-hud-cyan/10"
              aria-label={t.nyxheim.nextSlide}
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="mb-2 flex items-center justify-center gap-1 py-1">
          {slides.map((slide, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              className="carousel-indicator flex size-8 shrink-0 items-center justify-center"
              aria-label={
                slide.type === "video"
                  ? t.nyxheim.videoThumb
                  : `${t.nyxheim.slide} ${i + 1}`
              }
              aria-current={i === index ? true : undefined}
            >
              <span
                aria-hidden
                className={`block h-1.5 rounded-full ${
                  i === index ? "w-4 bg-hud-cyan" : "w-1.5 bg-hud-cyan"
                }`}
              />
            </button>
          ))}
        </div>
      )}

      {count > 1 && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          {slides.map((slide, i) => {
            const imageTotal = slides.filter((s) => s.type === "image").length;
            const imageIndex = slides.slice(0, i + 1).filter((s) => s.type === "image").length;
            const thumbName =
              slide.type === "video"
                ? t.nyxheim.videoThumb
                : `${t.nyxheim.screenshot} ${imageIndex} ${t.nyxheim.screenshotOf} ${imageTotal}`;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={thumbName}
                aria-current={i === index ? true : undefined}
                className={`relative h-12 w-16 shrink-0 overflow-hidden rounded border transition-colors ${
                  i === index ? "border-hud-cyan" : "border-hud-border/50 opacity-60"
                }`}
              >
                {slide.type === "video" ? (
                  <div className="flex h-full w-full items-center justify-center bg-hud-bg font-mono text-sm text-hud-cyan">
                    {t.nyxheim.videoThumb}
                  </div>
                ) : (
                  <Image src={slide.src} alt="" fill className="object-cover" unoptimized />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
