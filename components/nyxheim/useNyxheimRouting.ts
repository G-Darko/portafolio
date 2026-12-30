"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useHUDStore } from "@/lib/store/useHUDStore";
import { useNyxheimStore } from "@/lib/nyxheim/useNyxheimStore";
import { bodyToHref, historyToHref, nyxheimLinkBase, parseNyxheimPath, systemToHref } from "@/lib/nyxheim/routes";

/**
 * Syncs the Nyxheim world focus with Next.js routing, same guard pattern
 * as the old HUD routing: a `syncingFromUrl` flag so the URL → store pass
 * never echoes back as a store → URL push (no History API pushState loops,
 * no Turbopack panics).
 *
 * Every body opens by route (`/nyxheim`, `/duplica`, `/sinistra/typescript`,
 * `/erebo`, ...) with browser history and shareable deep links.
 */
export function useNyxheimRouting() {
  const router = useRouter();
  const pathname = usePathname();
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const focusedSkillId = useNyxheimStore((s) => s.focusedSkillId);
  const systemId = useNyxheimStore((s) => s.systemId);
  const historyOpen = useNyxheimStore((s) => s.historyOpen);
  const sessionActive = useHUDStore((s) => s.sessionActive);
  const bootupDone = useHUDStore((s) => s.bootupDone);

  const syncingFromUrl = useRef(false);
  const lastHref = useRef(pathname);

  // URL → store (back/forward, deep links, soft nav).
  useEffect(() => {
    if (!sessionActive && !bootupDone) return;
    const dest = parseNyxheimPath(pathname);
    if (!dest.valid) return;

    syncingFromUrl.current = true;
    const store = useNyxheimStore.getState();
    if (dest.history) {
      if (!store.historyOpen) store.openHistory();
    } else if (dest.bodyId) {
      if (store.focusedId !== dest.bodyId || store.focusedSkillId !== dest.skillId) {
        store.focus(dest.bodyId, dest.skillId);
      }
    } else if (dest.systemId) {
      if (store.systemId !== dest.systemId || store.focusedId !== null) {
        store.enterSystem(dest.systemId, { silent: true });
      }
    } else if (store.focusedId !== null || store.systemId !== null || store.historyOpen) {
      store.goUniverse({ silent: true });
    }
    lastHref.current = pathname;
    queueMicrotask(() => {
      syncingFromUrl.current = false;
    });
  }, [pathname, sessionActive, bootupDone, router]);

  // Store → URL (click a body, dock, section nav, skill).
  useEffect(() => {
    if (!sessionActive && !bootupDone) return;
    if (syncingFromUrl.current) return;

    // Links the world builds are root-relative while Exordia is the
    // active era (nyxheimLinkBase collapses the /era/exordia prefix);
    // the prefix only survives when Exordia is NOT the active era.
    const linkBase = nyxheimLinkBase(pathname);
    const href = focusedId
      ? bodyToHref(focusedId, focusedSkillId, linkBase)
      : historyOpen
        ? historyToHref(linkBase)
        : systemId
          ? systemToHref(systemId, linkBase)
          : linkBase
          ? `${linkBase}/`
          : "/";
    if (href === lastHref.current || href === pathname) {
      lastHref.current = href;
      return;
    }

    lastHref.current = href;
    router.push(href, { scroll: false });
  }, [focusedId, focusedSkillId, systemId, historyOpen, pathname, router, sessionActive, bootupDone]);
}
