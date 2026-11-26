import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "cn";
import { ArrowLeft } from "lucide-react";

export interface PageContainerProps {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function PageContainer({
  title,
  description,
  backHref,
  backLabel = "Back",
  actions,
  children,
  className,
}: PageContainerProps) {
  return (
    <div className={cn("space-y-6", className)}>
      <header className="space-y-2">
        {backHref && (
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>{backLabel}</span>
          </Link>
        )}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {description && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
          </div>

          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      </header>

      {children}
    </div>
  );
}
