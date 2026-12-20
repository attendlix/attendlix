"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

const ROUTE_SCROLL_MAP = new Map<string, number>();
const SIDEBAR_SCROLL_MAP = new Map<string, number>();

type NavKind = "fresh" | "pop" | null;

/**
 * Manages smooth tab-to-tab scroll behavior without shell reload jump:
 * - Fresh sidebar/nav clicks pass `{ scroll: false }` to Next router and smoothly
 *   reset window scroll to top only if scrolled down.
 * - Browser Back/Forward (`popstate`) restores the exact previously saved `window.scrollY`
 *   for that destination route.
 * - First load / deep link preserves initial top scroll cleanly without fighting native anchor/load.
 */
export function usePortalScrollRestoration(prefersReduced: boolean = false) {
  const pathname = usePathname() || "";
  const pendingKindRef = useRef<NavKind>(null);
  const currentPathRef = useRef<string>(pathname);
  const isInitialMountRef = useRef<boolean>(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Continuously record scroll position for current route
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (currentPathRef.current) {
          ROUTE_SCROLL_MAP.set(currentPathRef.current, window.scrollY);
        }
      });
    };

    const onPopState = () => {
      // Save outgoing route's latest scroll just in case, then flag next pathname change as Back/Forward
      if (currentPathRef.current) {
        ROUTE_SCROLL_MAP.set(currentPathRef.current, window.scrollY);
      }
      pendingKindRef.current = "pop";
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPopState);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    currentPathRef.current = pathname;

    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      pendingKindRef.current = null;
      return;
    }

    const kind = pendingKindRef.current;
    pendingKindRef.current = null;

    if (kind === "pop") {
      const savedY = ROUTE_SCROLL_MAP.get(pathname) ?? 0;
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, behavior: "auto" });
        });
      });
      return;
    }

    if (kind === "fresh" && window.scrollY > 0) {
      window.requestAnimationFrame(() => {
        window.scrollTo({
          top: 0,
          behavior: prefersReduced ? "auto" : "smooth",
        });
      });
    }
  }, [pathname, prefersReduced]);

  const navigateWithScroll = useCallback(
    (router: AppRouterInstance, nextPath: string) => {
      if (typeof window !== "undefined") {
        if (currentPathRef.current) {
          ROUTE_SCROLL_MAP.set(currentPathRef.current, window.scrollY);
        }
        pendingKindRef.current = "fresh";
      }
      router.push(nextPath, { scroll: false });
    },
    []
  );

  return { pathname, navigateWithScroll };
}

/**
 * Preserves sidebar `<nav>` scrollTop across navigations and auto-scrolls
 * the active nav button into view (`block: "nearest"`) without shifting `window.scrollY`.
 */
export function useSidebarAutoScroll(
  navRef: React.RefObject<HTMLElement | null>,
  storageKey: string,
  activeTab: string,
  extraOpenTrigger: boolean = true
) {
  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl || typeof window === "undefined") return;

    const saved = SIDEBAR_SCROLL_MAP.get(storageKey);
    if (typeof saved === "number" && saved > 0) {
      navEl.scrollTop = saved;
    } else {
      try {
        const raw = window.sessionStorage.getItem(`attendlix_nav_scroll_${storageKey}`);
        if (raw) {
          const parsed = Number(raw);
          if (!Number.isNaN(parsed) && parsed > 0) {
            navEl.scrollTop = parsed;
            SIDEBAR_SCROLL_MAP.set(storageKey, parsed);
          }
        }
      } catch {
        // Ignore storage errors
      }
    }

    const onScroll = () => {
      const top = navEl.scrollTop;
      SIDEBAR_SCROLL_MAP.set(storageKey, top);
      try {
        window.sessionStorage.setItem(`attendlix_nav_scroll_${storageKey}`, String(top));
      } catch {
        // Ignore storage errors
      }
    };

    navEl.addEventListener("scroll", onScroll, { passive: true });
    return () => navEl.removeEventListener("scroll", onScroll);
  }, [navRef, storageKey]);

  useEffect(() => {
    if (!extraOpenTrigger) return;
    const navEl = navRef.current;
    if (!navEl || typeof window === "undefined") return;

    const raf = window.requestAnimationFrame(() => {
      const activeBtn = navEl.querySelector<HTMLElement>('[data-active-nav="true"]');
      if (activeBtn) {
        activeBtn.scrollIntoView({ block: "nearest", inline: "nearest" });
        const top = navEl.scrollTop;
        SIDEBAR_SCROLL_MAP.set(storageKey, top);
        try {
          window.sessionStorage.setItem(`attendlix_nav_scroll_${storageKey}`, String(top));
        } catch {
          // Ignore storage errors
        }
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [navRef, storageKey, activeTab, extraOpenTrigger]);
}
