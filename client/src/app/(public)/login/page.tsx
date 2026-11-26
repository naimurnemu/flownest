import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Sign In | FlowNest",
  description: "Sign in to your FlowNest workspace.",
};

export default function LoginPage() {
  return (
    <section className="rounded-3xl border bg-card p-6 text-card-foreground shadow-sm space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-xl font-semibold tracking-tight">
          Sign in to FlowNest
        </h1>
        <p className="text-sm text-muted-foreground">
          Enter your credentials to access your teams, projects, and tasks.
        </p>
      </header>

      <LoginForm />

      <footer className="border-t pt-4 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-primary hover:underline"
        >
          Create an account
        </Link>
      </footer>
    </section>
  );
}
