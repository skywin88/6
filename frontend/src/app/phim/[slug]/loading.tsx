/** Khung xuong trang thong tin phim, khop 1:1 voi Hero halftone, thanh kinh nhe va luoi tap 6 cot. */
export default function Loading() {
  return (
    <div className="min-w-0 overflow-x-clip pb-14">
      {/* Khung anh nen full-bleed */}
      <section className="relative h-[320px] w-full overflow-hidden bg-canvas sm:h-[400px] lg:h-[480px] xl:h-[520px]">
        <div className="skeleton absolute inset-0" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, transparent 48%, color-mix(in srgb, var(--canvas) 82%, transparent) 80%, var(--canvas) 100%)",
          }}
        />
      </section>

      {/* The noi 2 cot chong mep duoi backdrop */}
      <div className="relative z-10 mx-auto -mt-24 max-w-[1440px] px-4 sm:-mt-32 sm:px-6 lg:px-10">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface/95 shadow-2xl shadow-black/45 sm:rounded-3xl">
          <div className="grid grid-cols-1 md:grid-cols-[270px_minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)]">
            {/* Cot trai: Poster + Tieu de + 2 hang badge + Pill cam + Tom tat + Thong so */}
            <aside className="flex flex-col border-b border-border p-5 md:border-b-0 md:border-r lg:p-6">
              <div className="mx-auto w-[156px] max-w-[260px] shrink-0 sm:w-[196px] md:mx-0 md:w-full">
                <div className="skeleton aspect-[2/3] w-full rounded-2xl shadow-2xl shadow-black/50" />
              </div>

              <div className="mt-4 flex flex-col items-center space-y-2 md:items-start">
                <div className="skeleton h-7 w-4/5 rounded-lg" />
                <div className="skeleton h-4 w-3/5 rounded" />

                {/* Hang 1 badge: chat luong, nam, so tap */}
                <div className="flex flex-wrap justify-center gap-1.5 pt-2 md:justify-start">
                  <div className="skeleton h-6 w-12 rounded-full" />
                  <div className="skeleton h-6 w-14 rounded-full" />
                  <div className="skeleton h-6 w-20 rounded-full" />
                </div>

                {/* Hang 2 badge: the loai */}
                <div className="flex flex-wrap justify-center gap-1.5 pt-0.5 md:justify-start">
                  <div className="skeleton h-6 w-16 rounded-full" />
                  <div className="skeleton h-6 w-20 rounded-full" />
                  <div className="skeleton h-6 w-14 rounded-full" />
                </div>

                {/* Pill trang thai mau cam ho phach */}
                <div className="pt-1">
                  <div className="h-7 w-40 rounded-full border border-[#ff8300]/25 bg-[#ff83001a]" />
                </div>
              </div>

              <div className="mt-5 space-y-2 border-t border-border/80 pt-4">
                <div className="skeleton h-3.5 w-20 rounded" />
                <div className="skeleton h-3.5 w-full rounded" />
                <div className="skeleton h-3.5 w-11/12 rounded" />
                <div className="skeleton h-3.5 w-3/4 rounded" />
              </div>

              <div className="mt-5 space-y-2.5 border-t border-border/80 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="skeleton h-3.5 w-16 rounded" />
                  <div className="skeleton h-5 w-24 rounded-full" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="skeleton h-3.5 w-14 rounded" />
                  <div className="skeleton h-3.5 w-16 rounded" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="skeleton h-3.5 w-20 rounded" />
                  <div className="skeleton h-5 w-20 rounded-full" />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="skeleton h-3.5 w-16 rounded" />
                  <div className="skeleton h-3.5 w-28 rounded" />
                </div>
              </div>
            </aside>

            {/* Cot phai: Thanh kinh hanh dong + Tab + 3 the May chu + Luoi tap 6 cot */}
            <div className="flex min-w-0 flex-col p-5 lg:p-7">
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/80 bg-canvas/45 p-4 sm:gap-4 sm:p-5">
                <div className="skeleton h-12 w-44 shrink-0 rounded-full sm:h-[52px]" />
                <div className="flex items-center gap-3 sm:gap-4">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div key={index} className="flex flex-col items-center gap-1.5 px-1.5">
                      <div className="skeleton size-10 rounded-full" />
                      <div className="skeleton h-2.5 w-12 rounded" />
                    </div>
                  ))}
                </div>
                <div className="skeleton h-10 w-28 rounded-full sm:ml-auto" />
              </div>

              {/* Thanh tab gach chan */}
              <div className="mt-6 flex items-center gap-6 border-b border-border pb-3">
                <div className="skeleton h-4 w-20 rounded" />
                <div className="skeleton h-4 w-16 rounded" />
                <div className="skeleton h-4 w-20 rounded" />
                <div className="skeleton h-4 w-16 rounded" />
              </div>

              {/* Cac ban chieu (3 the May chu) */}
              <div className="pt-6">
                <div className="skeleton mb-3 h-5 w-32 rounded" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 3 }, (_, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 rounded-xl border border-border bg-canvas/45 p-3"
                    >
                      <div className="skeleton size-10 shrink-0 rounded-lg" />
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="skeleton h-4 w-24 rounded" />
                        <div className="skeleton h-4 w-14 rounded-full" />
                      </div>
                      <div className="skeleton h-8 w-20 shrink-0 rounded-full" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Danh sach tap (6 cot x 18 o) */}
              <div className="pt-6">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="skeleton h-5 w-44 rounded" />
                  <div className="skeleton h-8 w-32 rounded-full" />
                </div>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5 lg:grid-cols-6">
                  {Array.from({ length: 18 }, (_, index) => (
                    <div key={index} className="skeleton h-11 rounded-lg sm:h-12" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
