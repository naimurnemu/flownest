import { Skeleton } from "../ui/skeleton";

export function CardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="space-y-3.5 rounded-3xl border bg-card p-5 shadow-2xs"
        >
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <div className="flex items-center justify-between border-t border-border/50 pt-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-2xs">
      <div className="flex items-center gap-4 border-b bg-muted/35 px-5 py-3.5">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="ml-auto h-3.5 w-20" />
      </div>
      <div className="divide-y">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-5 py-3.5">
            <div className="flex items-center gap-2.5 w-1/3 min-w-0">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3 w-36 max-w-full" />
              </div>
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="ml-auto h-8 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function FeedSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex items-start justify-between gap-4 rounded-3xl border bg-card p-4 shadow-2xs"
        >
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            <div className="space-y-2 flex-1">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-4/5" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
          <Skeleton className="h-7 w-20 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function MatrixSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-3xl border bg-card shadow-2xs"
        >
          <div className="flex items-center justify-between border-b bg-muted/30 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-8 rounded-xl" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-44" />
              </div>
            </div>
          </div>
          <div className="divide-y p-3">
            {Array.from({ length: 3 }).map((__, rowIdx) => (
              <div
                key={rowIdx}
                className="grid grid-cols-4 items-center gap-3 py-2.5"
              >
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="mx-auto size-4 rounded-sm" />
                <Skeleton className="mx-auto size-4 rounded-sm" />
                <Skeleton className="mx-auto size-4 rounded-sm" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BoardColumnsSkeleton({ columns = 4 }: { columns?: number }) {
  const cardsPerCol = [3, 2, 2, 1];

  return (
    <div className="flex items-start gap-4 overflow-x-auto pb-4">
      {Array.from({ length: columns }).map((_, colIdx) => {
        const cardCount = cardsPerCol[colIdx % cardsPerCol.length];
        return (
          <div
            key={colIdx}
            className="flex min-h-[500px] w-76 shrink-0 flex-col rounded-3xl border border-t-4 border-t-muted-foreground/25 bg-muted/20 p-2.5"
          >
            <div className="flex items-center justify-between px-2 py-2">
              <div className="flex items-center gap-2">
                <Skeleton className="size-2.5 rounded-full" />
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-5 w-7 rounded-full" />
              </div>
              <Skeleton className="size-6 rounded-full" />
            </div>

            <div className="mt-1 flex flex-col gap-2.5">
              {Array.from({ length: cardCount }).map((__, cardIdx) => (
                <div
                  key={cardIdx}
                  className="space-y-3 rounded-2xl border bg-card p-3.5 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-4 w-20 rounded-full" />
                  </div>
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                  <div className="flex gap-1.5">
                    <Skeleton className="h-4 w-14 rounded-full" />
                    <Skeleton className="h-4 w-12 rounded-full" />
                  </div>
                  <div className="flex items-center justify-between border-t border-border/50 pt-2.5">
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="size-6 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function BoardSkeleton({ columns = 4 }: { columns?: number }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border bg-card p-3.5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <Skeleton className="h-9 w-48 rounded-full" />
          <Skeleton className="h-9 w-52 rounded-full" />
          <Skeleton className="h-9 w-48 rounded-full" />
          <Skeleton className="h-9 w-36 rounded-full" />
          <div className="flex items-center -space-x-2 pl-1">
            <Skeleton className="size-8 rounded-full ring-2 ring-card" />
            <Skeleton className="size-8 rounded-full ring-2 ring-card" />
            <Skeleton className="size-8 rounded-full ring-2 ring-card" />
            <Skeleton className="size-8 rounded-full ring-2 ring-card" />
          </div>
        </div>
        <Skeleton className="h-6 w-32 rounded-full" />
      </div>

      <BoardColumnsSkeleton columns={columns} />
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="h-44 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-56 w-full rounded-3xl" />
        </div>
      </div>
    </div>
  );
}

export function ShellSkeleton() {
  return (
    <div className="flex min-h-screen bg-muted/15">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-sidebar md:flex">
        <div className="flex h-16 items-center gap-2.5 border-b px-5">
          <Skeleton className="size-8 rounded-xl" />
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="flex-1 space-y-6 p-3">
          <div className="space-y-1.5">
            <Skeleton className="mx-3 mb-2 h-3 w-20" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2.5 px-3 py-2">
                <Skeleton className="size-4 rounded-md" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <Skeleton className="mx-3 mb-2 h-3 w-24" />
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-2.5 px-3 py-2">
                <Skeleton className="size-4 rounded-md" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        </div>
        <div className="border-t p-4">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-full" />
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b bg-background/90 px-6">
          <Skeleton className="size-8 rounded-lg" />
          <div className="flex items-center gap-3">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-8 w-32 rounded-full" />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-6">
          <div className="mb-6 flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-7 w-36" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <Skeleton className="h-8 w-28 rounded-full" />
          </div>
          <BoardSkeleton columns={4} />
        </main>
      </div>
    </div>
  );
}

export interface LoadingStateProps {
  variant?: "cards" | "table" | "detail" | "board" | "feed" | "matrix" | "shell";
  count?: number;
}

export function LoadingState({
  variant = "cards",
  count,
}: LoadingStateProps) {
  if (variant === "shell") {
    return <ShellSkeleton />;
  }
  if (variant === "board") {
    return <BoardSkeleton columns={count} />;
  }
  if (variant === "feed") {
    return <FeedSkeleton rows={count} />;
  }
  if (variant === "matrix") {
    return <MatrixSkeleton count={count} />;
  }
  if (variant === "table") {
    return <TableSkeleton rows={count} />;
  }
  if (variant === "detail") {
    return <DetailSkeleton />;
  }
  return <CardsSkeleton count={count} />;
}
