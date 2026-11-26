import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, FolderKanban, Lock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthWrapper, ResetPasswordForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Set New Password | Flow Nest",
  description: "Choose a new password for your Flow Nest account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthWrapper
      badge="Update password"
      bannerTitle="Choose a fresh password for your account."
      bannerDescription="Once you save your new password, you can sign right back into your teams, active projects, and assigned tasks."
      showcaseVariant="security"
      highlights={[
        {
          icon: <Lock className="size-4" />,
          title: "Private & Protected",
          description:
            "Use at least 8 characters for a strong, memorable password.",
        },
        {
          icon: <CheckCircle2 className="size-4" />,
          title: "Ready Immediately",
          description:
            "Sign in with your new password as soon as you save it.",
        },
        {
          icon: <FolderKanban className="size-4" />,
          title: "Seamless Continuity",
          description:
            "All your tasks, comments, and team spaces are right where you left them.",
        },
      ]}
      cardTitle="Set a new password"
      cardDescription="Enter and confirm your new password below."
      footer={
        <>
          Back to{" "}
          <Link
            href="/login"
            className="font-medium text-primary hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthWrapper>
  );
}
