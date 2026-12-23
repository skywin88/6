"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

interface UseExitWatchGuardOptions {
  enabled: boolean;
  onBeforeLeave?: () => void;
}

type PendingNavigation = { type: "href"; href: string } | { type: "back" };

const GUARD_STATE_KEY = "__rapphimWatchGuard";

function hasGuardState(state: unknown): boolean {
  return Boolean(
    state &&
      typeof state === "object" &&
      (state as Record<string, unknown>)[GUARD_STATE_KEY] === true,
  );
}

function pushGuardEntry(): void {
  if (typeof window === "undefined") return;
  try {
    const baseState =
      window.history.state && typeof window.history.state === "object"
        ? (window.history.state as Record<string, unknown>)
        : {};
    window.history.pushState({ ...baseState, [GUARD_STATE_KEY]: true }, "", window.location.href);
  } catch {
    // Bo qua neu trinh duyet chan pushState.
  }
}

/**
 * Canh bao truoc khi nguoi dung roi trang xem phim do:
 * chan dong tab (beforeunload), bam lien ket cung goc va nut Back (popstate).
 */
export function useExitWatchGuard({ enabled, onBeforeLeave }: UseExitWatchGuardOptions) {
  const router = useRouter();
  const [promptOpen, setPromptOpen] = useState(false);

  const enabledRef = useRef(enabled);
  const promptOpenRef = useRef(promptOpen);
  const onBeforeLeaveRef = useRef(onBeforeLeave);
  const allowingLeaveRef = useRef(false);
  const guardPushedRef = useRef(false);
  const pendingActionRef = useRef<PendingNavigation | null>(null);

  useEffect(() => {
    enabledRef.current = enabled;
    if (!enabled) {
      pendingActionRef.current = null;
      allowingLeaveRef.current = false;
    }
  }, [enabled]);

  useEffect(() => {
    promptOpenRef.current = promptOpen;
  }, [promptOpen]);

  useEffect(() => {
    onBeforeLeaveRef.current = onBeforeLeave;
  }, [onBeforeLeave]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    allowingLeaveRef.current = false;
    if (!hasGuardState(window.history.state)) {
      pushGuardEntry();
    }
    guardPushedRef.current = true;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!enabledRef.current || allowingLeaveRef.current) return;
      onBeforeLeaveRef.current?.();
      event.preventDefault();
      event.returnValue = "";
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (!enabledRef.current || allowingLeaveRef.current) return;
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.hasAttribute("download") || anchor.hasAttribute("data-no-exit-guard")) return;

      const targetAttr = anchor.getAttribute("target");
      if (targetAttr && targetAttr !== "_self") return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;
      if (/^(mailto:|tel:|javascript:)/i.test(rawHref)) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (nextUrl.origin !== window.location.origin) return;
      if (
        nextUrl.pathname === window.location.pathname &&
        nextUrl.search === window.location.search
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      pendingActionRef.current = {
        type: "href",
        href: `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`,
      };
      setPromptOpen(true);
    };

    const handlePopState = (event: PopStateEvent) => {
      if (!enabledRef.current || allowingLeaveRef.current) return;
      if (promptOpenRef.current) {
        event.stopImmediatePropagation();
        return;
      }
      if (!guardPushedRef.current) return;
      guardPushedRef.current = false;
      event.stopImmediatePropagation();
      pendingActionRef.current = { type: "back" };
      setPromptOpen(true);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState, true);
    };
  }, [enabled]);

  const stay = useCallback(() => {
    const pending = pendingActionRef.current;
    pendingActionRef.current = null;
    setPromptOpen(false);
    if (pending?.type === "back" && enabledRef.current && !guardPushedRef.current) {
      pushGuardEntry();
      guardPushedRef.current = true;
    }
  }, []);

  const confirmLeave = useCallback(() => {
    const pending = pendingActionRef.current;
    pendingActionRef.current = null;
    allowingLeaveRef.current = true;
    setPromptOpen(false);
    onBeforeLeaveRef.current?.();

    if (!pending) return;
    if (pending.type === "back") {
      guardPushedRef.current = false;
      window.history.back();
      return;
    }
    router.push(pending.href);
  }, [router]);

  return { promptOpen, stay, confirmLeave };
}
