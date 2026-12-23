"use client";

import { useEffect, useRef } from "react";

interface ExitWatchModalProps {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
}

/**
 * Hop thoai xac nhan gon nhe khi nguoi dung sap roi trang dang xem do phim.
 */
export function ExitWatchModal({ open, onStay, onLeave }: ExitWatchModalProps) {
  const stayBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    stayBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onStay();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [open, onStay]);

  if (!open) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="exit-watch-title"
      aria-describedby="exit-watch-desc"
      className="fixed inset-0 z-[160] grid place-items-center p-4"
    >
      <button
        type="button"
        aria-label="Đóng hộp thoại và tiếp tục xem"
        onClick={onStay}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity duration-150 ease-[var(--ease-out)] motion-reduce:transition-none"
      />
      <div className="motion-modal-in relative z-10 w-full max-w-sm rounded-2xl border border-border bg-surface p-5 shadow-2xl shadow-black/50 sm:p-6">
        <h2 id="exit-watch-title" className="text-base font-bold tracking-tight text-fg sm:text-lg">
          Bạn đang xem dở phim
        </h2>
        <p id="exit-watch-desc" className="mt-1.5 text-sm leading-relaxed text-muted">
          Tiến độ sẽ được lưu tự động trước khi rời trang.
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-2.5">
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 px-4 text-sm font-semibold text-red-400 transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] hover:border-red-500/45 hover:bg-red-500/18 active:scale-[0.96] motion-reduce:transition-none"
          >
            Rời khỏi trang
          </button>
          <button
            ref={stayBtnRef}
            type="button"
            onClick={onStay}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-brand px-5 text-sm font-bold text-brand-fg shadow-md shadow-black/25 transition-[transform,filter] duration-150 ease-[var(--ease-out)] hover:brightness-110 active:scale-[0.96] motion-reduce:transition-none"
          >
            Tiếp tục xem
          </button>
        </div>
      </div>
    </div>
  );
}
