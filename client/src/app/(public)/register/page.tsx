import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Create Account | FlowNest",
  description: "Register a new FlowNest workspace account.",
};

export default function RegisterPage() {
  return (
    <section className="rounded-3xl border bg-card p-6 text-card-foreground shadow-sm space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-xl font-semibold tracking-tight">
          Create your account
        </h1>
        <p className="text-sm text-muted-foreground">
          Join FlowNest to collaborate with teams, manage projects, and track tasks.
        </p>
      </header>

      <RegisterForm />

      <footer className="border-t pt-4 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-primary hover:underline"
        >
          Sign in
        </Link>
      </footer>
    </section>
  );
}
