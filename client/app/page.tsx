"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Layers, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppSelector } from "@/hooks/use-store";

export default function HomePage() {
  const router = useRouter();
  const { token, hydrated } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (hydrated && token) {
      router.replace("/dashboard");
    }
  }, [hydrated, token, router]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5 font-semibold tracking-tight">
            <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Layers className="size-4" />
            </div>
            <span className="text-lg">FlowNest</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex flex-1 max-w-5xl flex-col items-center justify-center px-6 py-20 text-center">
        <span className="rounded-full border bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
          Role-Based Team, Project &amp; Task Management
        </span>
        <h1 className="mt-6 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Organize teams, ship projects, and track every task in one workspace.
        </h1>
        <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Built on NestJS, Next.js, Redux Toolkit, and TanStack Query with real-time
          notifications, subtasks, audit logs, and granular RBAC permissions.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/login">
            <Button size="lg">
              Open Workspace
              <ArrowRight className="size-4" />
            </Button>
          </Link>
          <Link href="/register">
            <Button variant="outline" size="lg">
              Create Account
            </Button>
          </Link>
        </div>

        <div className="mt-16 grid w-full gap-4 text-left sm:grid-cols-3">
          <div className="rounded-2xl border bg-card p-5">
            <Users className="size-5 text-primary" />
            <h3 className="mt-3 font-semibold">Teams &amp; Invitations</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Create teams, look up registered members by email, and manage invitations.
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-5">
            <CheckCircle2 className="size-5 text-primary" />
            <h3 className="mt-3 font-semibold">Projects, Tasks &amp; Discussions</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Track project status, nested subtasks, comments, edit diffs, and activity feeds.
            </p>
          </div>
          <div className="rounded-2xl border bg-card p-5">
            <ShieldCheck className="size-5 text-primary" />
            <h3 className="mt-3 font-semibold">Access Control</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Admin management for users, active status, roles, and fine-grained permissions.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
