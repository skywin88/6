const TOP10_PLACEHOLDERS = [0, 1, 2, 3, 4];
const ROW_PLACEHOLDERS = [0, 1, 2, 3, 4, 5];

function StandardRowSkeleton({ label }: { label: string }) {
  return (
    <section aria-label={label} className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="skeleton h-6 w-44 rounded-lg" />
        <div className="skeleton h-7 w-24 rounded-full" />
      </div>
      <div className="flex gap-4 overflow-hidden pb-2">
        {ROW_PLACEHOLDERS.map((item) => (
          <div
            key={item}
            className="w-[168px] shrink-0 overflow-hidden rounded-[var(--ux-radius-card,0.3125rem)] border border-border bg-surface sm:w-[186px] md:w-[196px] lg:w-[202px] xl:w-[204px] 2xl:w-[216px]"
          >
            <div className="skeleton aspect-[2/3] w-full" />
            <div className="space-y-2 p-2.5">
              <div className="skeleton h-4 w-5/6 rounded" />
              <div className="skeleton h-3 w-2/3 rounded" />
              <div className="skeleton h-3 w-1/2 rounded" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Đang tải trang chủ"
      className="min-h-screen w-full overflow-x-clip"
    >
      <span className="sr-only">Đang mở rạp phim của bạn...</span>

      {/* Khung skeleton hero banner */}
      <div className="relative h-[460px] w-full overflow-hidden bg-surface sm:h-[520px] lg:h-[600px]">
        <div className="skeleton absolute inset-0" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-3 bg-gradient-to-t from-canvas via-canvas/70 to-transparent px-5 pb-10 pt-24 sm:px-8 lg:px-12 xl:px-[calc(3rem+var(--ad-safe-x,0px))] 2xl:px-[calc(4.5rem+var(--ad-safe-x,0px))]">
          <div className="skeleton h-9 w-2/3 max-w-md rounded-lg sm:h-11" />
          <div className="skeleton h-4 w-1/2 max-w-sm rounded" />
          <div className="flex gap-2 pt-1">
            <div className="skeleton h-6 w-16 rounded-full" />
            <div className="skeleton h-6 w-14 rounded-full" />
            <div className="skeleton h-6 w-20 rounded-full" />
          </div>
          <div className="flex gap-3 pt-2">
            <div className="skeleton h-11 w-32 rounded-full" />
            <div className="skeleton h-11 w-28 rounded-full" />
          </div>
        </div>
      </div>

      {/* Khung skeleton Top 10 va 2 hang phim tieu chuan */}
      <div className="space-y-10 px-5 pt-6 pb-10 sm:px-8 lg:px-12 xl:px-[calc(3rem+var(--ad-safe-x,0px))] 2xl:px-[calc(4.5rem+var(--ad-safe-x,0px))]">
        <section aria-label="Đang tải Top 10" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="skeleton h-6 w-52 rounded-lg" />
            <div className="skeleton h-7 w-24 rounded-full" />
          </div>
          <div className="flex items-stretch gap-3">
            <div className="flex min-w-0 flex-1 gap-4 overflow-hidden pb-2">
              {TOP10_PLACEHOLDERS.map((item) => (
                <div
                  key={item}
                  className="w-[174px] shrink-0 sm:w-[210px] md:w-[224px] lg:w-[calc((100%-64px)/5)] lg:min-w-[160px] 2xl:w-[calc((100%-64px)/5)]"
                >
                  <div
                    className={`skeleton aspect-[2/3] w-full ${
                      item % 2 === 0 ? "top10-slant-odd" : "top10-slant-even"
                    }`}
                  />
                  <div className="flex items-start gap-2.5 px-0.5 pt-2.5">
                    <div className="skeleton h-11 w-9 shrink-0 rounded" />
                    <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                      <div className="skeleton h-4 w-5/6 rounded" />
                      <div className="skeleton h-3 w-2/3 rounded" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden w-12 shrink-0 flex-col gap-2 pb-16 lg:flex">
              <div className="skeleton flex-1 rounded-xl" />
              <div className="skeleton flex-1 rounded-xl" />
            </div>
          </div>
        </section>

        <StandardRowSkeleton label="Đang tải hàng phim 1" />
        <StandardRowSkeleton label="Đang tải hàng phim 2" />
      </div>
    </div>
  );
}
