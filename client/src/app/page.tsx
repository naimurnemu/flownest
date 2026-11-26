import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Circle,
  Clock,
  FolderKanban,
  Layers,
  ListChecks,
  Lock,
  LogIn,
  Mail,
  MessageSquare,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Flow Nest — Calm, Organized Project & Team Collaboration",
  description:
    "Bring your teams, projects, subtasks, and discussions together in one organized workspace.",
};

const PRODUCT_HIGHLIGHTS = [
  {
    icon: Users,
    category: "Team Spaces",
    title: "Organize work around real teams",
    description:
      "Create dedicated spaces for engineering, design, or operations. Invite colleagues by email and keep responsibilities clear across every group.",
    pills: ["Team Rosters", "Email Invitations", "Clear Ownership"],
  },
  {
    icon: FolderKanban,
    category: "Project Tracking",
    title: "See every project from kickoff to launch",
    description:
      "Group related deliverables into focused projects and track progress from early planning through active execution and completion.",
    pills: ["Planned", "Active", "Completed"],
  },
  {
    icon: ListChecks,
    category: "Tasks & Subtasks",
    title: "Break big goals into manageable steps",
    description:
      "Turn complex milestones into clear tasks and nested subtasks with priorities, labels, and a dedicated owner on every item.",
    pills: ["Subtask Checklists", "Priority Levels", "Custom Labels"],
  },
  {
    icon: MessageSquare,
    category: "Context & History",
    title: "Keep conversations attached to the work",
    description:
      "Discuss details right inside each task, review a clear timeline of updates, and get notified the moment a teammate needs your input.",
    pills: ["Task Comments", "Change History", "Instant Alerts"],
  },
] as const;

const TEAM_ROLES = [
  {
    role: "Workspace Admins",
    badgeVariant: "secondary" as const,
    headline: "Keep your organization tidy as you scale",
    points: [
      "Manage member directory and active workspace access",
      "Tailor roles so every department has the right tools",
      "Maintain clear visibility across growing teams",
    ],
  },
  {
    role: "Team Managers",
    badgeVariant: "default" as const,
    headline: "Lead projects without chasing status updates",
    points: [
      "Create team spaces and invite collaborators by email",
      "Launch projects, set priorities, and assign owners",
      "Spot bottlenecks early with clear progress overviews",
    ],
  },
  {
    role: "Team Members",
    badgeVariant: "outline" as const,
    headline: "Focus on meaningful work, not scattered threads",
    points: [
      "Start each day with a clear view of assigned tasks",
      "Break deliverables into subtasks and share updates",
      "Stay aligned with timely notifications and comments",
    ],
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-lg font-semibold tracking-tight"
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Layers className="size-4" />
            </span>
            <span>Flow Nest</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a
              href="#features"
              className="transition-colors hover:text-foreground"
            >
              Features
            </a>
            <a
              href="#teams"
              className="transition-colors hover:text-foreground"
            >
              How Teams Work
            </a>
            <a
              href="#get-started"
              className="transition-colors hover:text-foreground"
            >
              Get Started
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="inline-flex h-9 items-center justify-center rounded-4xl border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center gap-1.5 rounded-4xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
            >
              <span>Get started</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-primary/[0.05] via-background to-background py-14 sm:py-20 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -z-10 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
          />

          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
            <div className="space-y-6 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/[0.07] px-3.5 py-1 text-xs font-medium text-primary">
                <Sparkles className="size-3.5" />
                <span>Calm, structured workspace for modern teams</span>
              </span>

              <h1 className="font-heading text-4xl font-bold tracking-tight sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                Keep every team, project, and task moving in sync.
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Flow Nest brings your team spaces, project milestones, subtasks,
                and day-to-day discussions into one clear place—so everyone
                knows what matters today, who owns it, and what ships next.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-4xl bg-primary px-6 text-sm font-medium text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/85"
                >
                  <UserPlus className="size-4" />
                  <span>Create your free account</span>
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-11 items-center gap-2 rounded-4xl border bg-card px-6 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <LogIn className="size-4" />
                  <span>Sign in to workspace</span>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t pt-6 sm:max-w-lg">
                <div>
                  <p className="font-heading text-xl font-bold">Clear</p>
                  <p className="text-xs text-muted-foreground">
                    Owners &amp; priorities on every task
                  </p>
                </div>
                <div>
                  <p className="font-heading text-xl font-bold">Connected</p>
                  <p className="text-xs text-muted-foreground">
                    Comments &amp; updates in one place
                  </p>
                </div>
                <div>
                  <p className="font-heading text-xl font-bold">Focused</p>
                  <p className="text-xs text-muted-foreground">
                    Built for fast daily collaboration
                  </p>
                </div>
              </div>
            </div>

            {/* Realistic Floated Workspace Preview */}
            <div className="lg:col-span-5">
              <div className="rounded-[2rem] border border-border/90 bg-card/95 p-6 shadow-[0_28px_70px_-15px_rgba(15,23,42,0.18)] ring-1 ring-primary/15 backdrop-blur-xl dark:shadow-[0_28px_70px_-15px_rgba(0,0,0,0.65)] space-y-4">
                <div className="flex items-center justify-between border-b pb-3.5">
                  <div className="flex items-center gap-2">
                    <FolderKanban className="size-4 text-primary" />
                    <div>
                      <p className="text-sm font-semibold leading-none">
                        Mobile App Redesign
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Product &amp; Design Team &middot; 8 members
                      </p>
                    </div>
                  </div>
                  <Badge>Active</Badge>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Sprint progress</span>
                    <span className="text-muted-foreground">
                      14 of 18 tasks completed
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full w-3/4 rounded-full bg-primary" />
                  </div>
                </div>

                {/* Realistic Task Card */}
                <div className="rounded-2xl border bg-background/75 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold">
                        Polish customer onboarding &amp; welcome flow
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Assigned to Maya Patel &middot; Design
                      </p>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">
                      High priority
                    </Badge>
                  </div>

                  <div className="space-y-1.5 border-l-2 border-primary/25 pl-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="size-3.5 text-emerald-500" />
                        Finalize copy for welcome screens
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        Done
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Circle className="size-3.5 text-primary" />
                        Schedule walkthrough with mobile engineering
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        In Review
                      </span>
                    </div>
                  </div>
                </div>

                {/* Realistic Activity & Notification */}
                <div className="flex items-center justify-between rounded-2xl bg-muted/45 px-3.5 py-2.5 text-xs">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="size-3.5 text-primary" />
                    <span>
                      <strong className="font-medium text-foreground">
                        Alex Rivera
                      </strong>{" "}
                      moved &ldquo;Navigation QA&rdquo; to Done
                    </span>
                  </span>
                  <span className="text-[11px] text-muted-foreground">5m</span>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/[0.06] px-3.5 py-2.5 text-xs">
                  <span className="flex items-center gap-2 font-medium text-primary">
                    <Bell className="size-3.5" />
                    New invitation: Join Core Platform Team
                  </span>
                  <Mail className="size-3.5 text-primary" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Grid */}
        <section
          id="features"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Why teams choose Flow Nest
            </p>
            <h2 className="font-heading text-3xl font-bold tracking-tight">
              Everything you need to plan, collaborate, and deliver.
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Designed to stay out of your way while giving managers and
              contributors complete clarity on what comes next.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {PRODUCT_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="flex flex-col justify-between rounded-[1.75rem] border bg-card p-6 shadow-xs transition-shadow hover:shadow-md"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <Icon className="size-5" />
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">
                        {item.category}
                      </span>
                    </div>
                    <h3 className="font-heading text-lg font-semibold">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-1.5 border-t pt-4">
                    {item.pills.map((pill) => (
                      <Badge key={pill} variant="outline" className="text-xs">
                        {pill}
                      </Badge>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Built for Every Role */}
        <section id="teams" className="border-y bg-muted/20 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Built for collaboration
              </p>
              <h2 className="font-heading text-3xl font-bold tracking-tight">
                A tailored view for everyone in your workspace.
              </h2>
            </div>

            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {TEAM_ROLES.map((item) => (
                <div
                  key={item.role}
                  className="rounded-[1.75rem] border bg-card p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant={item.badgeVariant}>{item.role}</Badge>
                    <Users className="size-4 text-muted-foreground" />
                  </div>
                  <h3 className="font-heading text-lg font-semibold">
                    {item.headline}
                  </h3>
                  <ul className="space-y-2.5 text-sm text-muted-foreground">
                    {item.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Registration & Sign-In Callout */}
        <section
          id="get-started"
          className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col justify-between rounded-[2rem] border border-primary/25 bg-gradient-to-br from-primary/[0.08] via-card to-card p-8 shadow-md">
              <div className="space-y-3">
                <Badge>New to Flow Nest</Badge>
                <h3 className="font-heading text-2xl font-bold tracking-tight">
                  Set up your account in seconds
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Join with your work email to accept team invitations, organize
                  projects, break down subtasks, and collaborate with your
                  colleagues.
                </p>
              </div>
              <div className="mt-6">
                <Link
                  href="/register"
                  className="inline-flex h-10 items-center gap-2 rounded-4xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
                >
                  <UserPlus className="size-4" />
                  <span>Create your account</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[2rem] border bg-card p-8 shadow-md">
              <div className="space-y-3">
                <Badge variant="outline">Existing Member</Badge>
                <h3 className="font-heading text-2xl font-bold tracking-tight">
                  Jump back into your workspace
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Already part of a team on Flow Nest? Sign in to see your
                  dashboard, latest notifications, and active tasks.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center gap-2 rounded-4xl border bg-background px-5 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <LogIn className="size-4" />
                  <span>Sign in</span>
                </Link>
                <Link
                  href="/forgot-password"
                  className="inline-flex h-10 items-center gap-1.5 px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Lock className="size-3.5" />
                  <span>Reset password</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span className="font-medium text-foreground">
            Flow Nest &mdash; Team &amp; Project Collaboration
          </span>
          <div className="flex items-center gap-5">
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Create account
            </Link>
            <Link href="/forgot-password" className="hover:text-foreground">
              Forgot password
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
