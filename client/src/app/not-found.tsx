import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Compass className="size-6" />
      </div>

      <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
        The route or resource you are looking for does not exist or may have been moved.
      </p>

      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/dashboard"
          className="inline-flex h-9 items-center justify-center rounded-4xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
        >
          Go to Dashboard
        </Link>
        <Link
          href="/login"
          className="inline-flex h-9 items-center justify-center rounded-4xl border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
        >
          Sign in
        </Link>
      </div>
    </div>
  );
}
