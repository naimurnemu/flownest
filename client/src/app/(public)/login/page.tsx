import type { Metadata } from "next";
import Link from "next/link";
import { Bell, CheckCircle2, MessageSquare } from "lucide-react";
import { AuthWrapper, LoginForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Sign In | Flow Nest",
  description: "Sign in to your Flow Nest workspace.",
};

export default function LoginPage() {
  return (
    <AuthWrapper
      badge="Welcome back"
      bannerTitle="Pick up right where your team left off."
      bannerDescription="Review today's priorities, check updates from your teammates, and keep every active project moving smoothly toward launch."
      showcaseVariant="workspace"
      highlights={[
        {
          icon: <CheckCircle2 className="size-4" />,
          title: "Clear Priorities",
          description:
            "See what's assigned to you and which subtasks need attention today.",
        },
        {
          icon: <MessageSquare className="size-4" />,
          title: "Focused Discussions",
          description:
            "Keep feedback and decisions attached directly to each task.",
        },
        {
          icon: <Bell className="size-4" />,
          title: "Instant Updates",
          description:
            "Stay in the loop when teammates invite you or share progress.",
        },
      ]}
      cardTitle="Sign in"
      cardDescription="Enter your email and password to open your workspace."
      footer={
        <>
          New to Flow Nest?{" "}
          <Link
            href="/register"
            className="font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthWrapper>
  );
}
