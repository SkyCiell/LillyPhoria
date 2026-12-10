import type {
  CategoryDistributionPoint,
  DailyCirculationPoint,
} from '../../types/database';

export function DailyCirculationChart({
  data,
}: {
  data: DailyCirculationPoint[];
}) {
  const maxVal = Math.max(
    2,
    ...data.map((d) => Math.max(d.borrowed, d.returned))
  );

  const totalBorrowed = data.reduce((sum, d) => sum + d.borrowed, 0);
  const totalReturned = data.reduce((sum, d) => sum + d.returned, 0);

  return (
    <section className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-editorial text-2xl font-semibold text-[#30243F]">
            Books Borrowed vs. Returned Per Day (Last 14 Days)
          </h2>
          <p className="mt-1 text-xs text-[#62427F]">
            Real circulation events recorded over the past two weeks: {totalBorrowed}{' '}
            borrowed and {totalReturned} returned.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-[#49345F]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-xs bg-[#62427F]"
              aria-hidden="true"
            />
            Borrowed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-xs border border-[#62427F] bg-[#C69BE8]"
              aria-hidden="true"
            />
            Returned
          </span>
        </div>
      </div>

      <div className="mt-6 overflow-x-auto pb-2">
        <div className="min-w-[560px]">
          <div className="grid grid-cols-14 items-end gap-2 border-b border-[#B68ADB]/45 pb-2 pt-4 h-48">
            {data.map((point) => {
              const borrowPct = Math.round((point.borrowed / maxVal) * 100);
              const returnPct = Math.round((point.returned / maxVal) * 100);

              return (
                <div
                  key={point.date}
                  className="flex h-full flex-col items-center justify-end gap-1"
                  title={`${point.label}: ${point.borrowed} borrowed, ${point.returned} returned`}
                >
                  <div className="flex h-full w-full items-end justify-center gap-1">
                    <div
                      className="w-2.5 rounded-t-xs bg-[#62427F] transition-all duration-200"
                      style={{
                        height: point.borrowed > 0 ? `${Math.max(10, borrowPct)}%` : '3px',
                        opacity: point.borrowed > 0 ? 1 : 0.2,
                      }}
                    />
                    <div
                      className="w-2.5 rounded-t-xs border border-[#62427F]/70 bg-[#C69BE8] transition-all duration-200"
                      style={{
                        height: point.returned > 0 ? `${Math.max(10, returnPct)}%` : '3px',
                        opacity: point.returned > 0 ? 1 : 0.25,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-2 grid grid-cols-14 gap-2 text-center">
            {data.map((point, idx) => (
              <span
                key={point.date}
                className="text-xs font-medium text-[#62427F] tabular-nums"
              >
                {idx % 2 === 0 ? point.label : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function CategoryStockChart({
  categories,
}: {
  categories: CategoryDistributionPoint[];
}) {
  const maxCopies = Math.max(1, ...categories.map((c) => c.totalCopies));

  return (
    <section className="rounded-xl border border-[#B68ADB]/45 bg-[#FCF7FD] p-5 sm:p-6">
      <div>
        <h2 className="font-editorial text-2xl font-semibold text-[#30243F]">
          Shelf Availability by Subject Category
        </h2>
        <p className="mt-1 text-xs text-[#62427F]">
          Compares available copies against total stock across every cataloged
          subject.
        </p>
      </div>

      {categories.length === 0 ? (
        <p className="mt-6 text-sm text-[#62427F]">
          No books have been cataloged yet. Add a volume to inspect category stock.
        </p>
      ) : (
        <ul className="mt-5 space-y-4">
          {categories.slice(0, 7).map((cat) => {
            const totalPct = Math.round((cat.totalCopies / maxCopies) * 100);
            const availPct =
              cat.totalCopies > 0
                ? Math.round((cat.availableCopies / cat.totalCopies) * 100)
                : 0;

            return (
              <li key={cat.category} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#30243F]">
                    {cat.category}{' '}
                    <span className="font-normal text-[#62427F]">
                      ({cat.bookCount} {cat.bookCount === 1 ? 'title' : 'titles'})
                    </span>
                  </span>
                  <span className="font-medium text-[#49345F] tabular-nums">
                    {cat.availableCopies} / {cat.totalCopies} available
                  </span>
                </div>
                <div
                  className="h-3 w-full overflow-hidden rounded-full bg-[#EBDCF7]"
                  aria-label={`${cat.category}: ${cat.availableCopies} of ${cat.totalCopies} copies available`}
                >
                  <div
                    className="h-full rounded-full bg-[#C69BE8]/70 border border-[#9065BB]/45"
                    style={{ width: `${Math.max(6, totalPct)}%` }}
                  >
                    <div
                      className="h-full rounded-full bg-[#62427F]"
                      style={{ width: `${availPct}%` }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
