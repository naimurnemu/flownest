import type { ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  Circle,
  Clock,
  FolderKanban,
  Layers,
  Mail,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export type AuthShowcaseVariant =
  | "workspace"
  | "onboarding"
  | "recovery"
  | "security";

export interface AuthBannerHighlight {
  icon: ReactNode;
  title: string;
  description: string;
}

export interface AuthWrapperProps {
  badge: string;
  bannerTitle: string;
  bannerDescription: string;
  showcaseVariant: AuthShowcaseVariant;
  highlights: AuthBannerHighlight[];
  cardTitle: string;
  cardDescription: string;
  children: ReactNode;
  footer: ReactNode;
}

function BannerProductPreview({ variant }: { variant: AuthShowcaseVariant }) {
  if (variant === "workspace") {
    return (
      <div className="space-y-3.5 rounded-3xl border border-border/70 bg-background/90 p-5 shadow-lg backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <div className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold">
              Product Design &middot; Mobile App Launch
            </span>
          </div>
          <Badge variant="secondary" className="text-[11px]">
            Active project
          </Badge>
        </div>

        <div className="space-y-2.5">
          <div className="rounded-2xl border bg-card p-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">
                Finalize customer onboarding experience
              </p>
              <Badge className="text-[10px]">High priority</Badge>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>Assigned to Maya Patel</span>
              <span>&middot;</span>
              <span className="inline-flex items-center gap-1">
                <MessageSquare className="size-3.5 text-primary" />4 comments
              </span>
              <span className="ml-auto font-medium text-foreground">
                In Progress
              </span>
            </div>
          </div>

          <div className="ml-4 space-y-1.5 border-l-2 border-primary/25 pl-3.5">
            <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs">
              <span className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                Review welcome screen copy with team
              </span>
              <span className="text-[11px] text-muted-foreground">Done</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs">
              <span className="flex items-center gap-2 font-medium">
                <Circle className="size-3.5 text-primary" />
                QA checklist for mobile navigation
              </span>
              <span className="text-[11px] text-muted-foreground">
                In Review
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-primary/[0.07] px-3.5 py-2 text-xs">
          <span className="flex items-center gap-2 font-medium text-primary">
            <Bell className="size-3.5" />
            Daniel left feedback on &ldquo;Onboarding screens&rdquo;
          </span>
          <span className="text-[11px] text-muted-foreground">2m ago</span>
        </div>
      </div>
    );
  }

  if (variant === "onboarding") {
    return (
      <div className="space-y-3.5 rounded-3xl border border-border/70 bg-background/90 p-5 shadow-lg backdrop-blur-md">
        <div className="flex items-center justify-between border-b pb-3">
          <span className="text-xs font-semibold">
            Your teams &amp; projects in one place
          </span>
          <span className="text-xs text-muted-foreground">3 active teams</span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-2xl border bg-card p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <Users className="size-3.5 text-primary" />
                Core Product Team
              </span>
              <Badge variant="outline" className="text-[10px]">
                8 members
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              4 active projects &middot; Led by Elena Rostova
            </p>
          </div>

          <div className="rounded-2xl border bg-card p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <FolderKanban className="size-3.5 text-primary" />
                Q4 Website Refresh
              </span>
              <Badge variant="secondary" className="text-[10px]">
                On track
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              12 tasks completed this week
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-primary/25 bg-primary/[0.05] px-3.5 py-2.5 text-xs">
          <span className="flex items-center gap-2 font-medium">
            <Mail className="size-4 text-primary" />
            You&apos;ve been invited to join Growth &amp; Marketing
          </span>
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-medium text-primary-foreground">
            Accept
          </span>
        </div>
      </div>
    );
  }

  if (variant === "recovery") {
    return (
      <div className="space-y-3 rounded-3xl border border-border/70 bg-background/90 p-5 shadow-lg backdrop-blur-md">
        <div className="flex items-center justify-between border-b pb-3">
          <span className="text-xs font-semibold">
            Quick, hassle-free account recovery
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3.5" />
            Takes under a minute
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <div className="rounded-2xl border bg-card p-3.5 space-y-1">
            <p className="text-xs font-semibold">1. Enter your email</p>
            <p className="text-[11px] text-muted-foreground">
              Use the work email address linked to your Flow Nest workspace.
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-3.5 space-y-1">
            <p className="text-xs font-semibold">2. Open your inbox</p>
            <p className="text-[11px] text-muted-foreground">
              Click the password reset link we send to your email address.
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-3.5 space-y-1">
            <p className="text-xs font-semibold">3. Back to your team</p>
            <p className="text-[11px] text-muted-foreground">
              Save your new password and jump right back into your projects.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-3xl border border-border/70 bg-background/90 p-5 shadow-lg backdrop-blur-md">
      <div className="flex items-center justify-between border-b pb-3">
        <span className="text-xs font-semibold">
          Keep your workspace safe &amp; uninterrupted
        </span>
        <ShieldCheck className="size-4 text-primary" />
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-2xl border bg-card p-3.5 space-y-1">
          <p className="text-xs font-semibold">Strong password protection</p>
          <p className="text-[11px] text-muted-foreground">
            Choose a memorable phrase with at least 8 characters to keep your
            account protected.
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-3.5 space-y-1">
          <p className="text-xs font-semibold">Nothing is lost</p>
          <p className="text-[11px] text-muted-foreground">
            Your teams, assigned tasks, comments, and notifications remain
            waiting for you.
          </p>
        </div>
      </div>
    </div>
  );
}

export function AuthWrapper({
  badge,
  bannerTitle,
  bannerDescription,
  showcaseVariant,
  highlights,
  cardTitle,
  cardDescription,
  children,
  footer,
}: AuthWrapperProps) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-0">
        {/* 8-Column Product Showcase Banner */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-[2.25rem] border border-primary/15 bg-gradient-to-br from-primary/[0.08] via-card to-secondary/65 p-7 sm:p-10 lg:col-span-8 lg:min-h-[640px] lg:p-12 lg:pr-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-primary/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -bottom-24 size-72 rounded-full bg-primary/10 blur-3xl"
          />

          <div className="relative z-10 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background/85 px-3.5 py-1 text-xs font-medium text-primary backdrop-blur">
              <Sparkles className="size-3.5" />
              <span>{badge}</span>
            </span>

            <h1 className="max-w-2xl font-heading text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.45rem] lg:leading-[1.15]">
              {bannerTitle}
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {bannerDescription}
            </p>
          </div>

          <div className="relative z-10 my-7">
            <BannerProductPreview variant={showcaseVariant} />
          </div>

          <div className="relative z-10 grid gap-3 sm:grid-cols-3">
            {highlights.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-border/60 bg-background/70 p-3.5 backdrop-blur-sm"
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="text-primary">{item.icon}</span>
                  <span>{item.title}</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 4-Column Floated Auth Card */}
        <section className="relative z-20 lg:col-span-4 lg:-ml-10">
          <div className="rounded-[2rem] border border-border/90 bg-card/95 p-7 text-card-foreground shadow-[0_28px_70px_-15px_rgba(15,23,42,0.22)] ring-1 ring-primary/15 backdrop-blur-xl sm:p-8 dark:shadow-[0_28px_70px_-15px_rgba(0,0,0,0.7)]">
            <header className="mb-6 space-y-2">
              <Link
                href="/"
                className="inline-flex items-center gap-2 text-xs font-semibold text-primary"
              >
                <span className="flex size-6 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Layers className="size-3.5" />
                </span>
                <span>Flow Nest</span>
              </Link>
              <h2 className="font-heading text-2xl font-bold tracking-tight">
                {cardTitle}
              </h2>
              <p className="text-sm text-muted-foreground">{cardDescription}</p>
            </header>

            {children}

            <footer className="mt-6 border-t pt-4 text-center text-sm text-muted-foreground">
              {footer}
            </footer>
          </div>
        </section>
      </div>
    </div>
  );
}
