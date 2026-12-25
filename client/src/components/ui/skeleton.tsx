import type * as React from "react";
import { cn } from "cn";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "relative overflow-hidden rounded-2xl bg-muted/75 before:absolute before:inset-0 before:-translate-x-full before:animate-[skeleton-shimmer_1.7s_infinite] before:bg-gradient-to-r before:from-transparent before:via-foreground/[0.06] before:to-transparent dark:bg-muted/45 dark:before:via-white/[0.07]",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
