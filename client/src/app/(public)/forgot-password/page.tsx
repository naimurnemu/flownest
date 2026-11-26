import type { Metadata } from "next";
import Link from "next/link";
import { Clock, MailCheck, ShieldCheck } from "lucide-react";
import { AuthWrapper, ForgotPasswordForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Reset Password | Flow Nest",
  description: "Request a password reset link for your Flow Nest account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthWrapper
      badge="Account recovery"
      bannerTitle="Trouble signing in? Let's get you back to work."
      bannerDescription="Enter the email address connected to your Flow Nest workspace and we'll send you a secure link to set a new password."
      showcaseVariant="recovery"
      highlights={[
        {
          icon: <MailCheck className="size-4" />,
          title: "Direct to Your Inbox",
          description:
            "Receive a private link to choose a new password safely.",
        },
        {
          icon: <Clock className="size-4" />,
          title: "Quick Turnaround",
          description:
            "Reset links stay active for 15 minutes for your protection.",
        },
        {
          icon: <ShieldCheck className="size-4" />,
          title: "Account Privacy",
          description:
            "Your workspace membership and project history stay untouched.",
        },
      ]}
      cardTitle="Forgot password?"
      cardDescription="We'll send password reset instructions to your email."
      footer={
        <>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-medium text-primary hover:underline"
          >
            Back to Sign in
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthWrapper>
  );
}
