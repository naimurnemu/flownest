import type { Metadata } from "next";
import Link from "next/link";
import { FolderKanban, Mail, Users } from "lucide-react";
import { AuthWrapper, RegisterForm } from "@/features/auth";

export const metadata: Metadata = {
  title: "Create Account | FlowNest",
  description: "Create your FlowNest account to collaborate with your team.",
};

export default function RegisterPage() {
  return (
    <AuthWrapper
      badge="Start collaborating"
      bannerTitle="Bring clarity to every project from day one."
      bannerDescription="Create your account in seconds to join your teammates, organize upcoming milestones, and turn big goals into clear, trackable steps."
      showcaseVariant="onboarding"
      highlights={[
        {
          icon: <Users className="size-4" />,
          title: "Team Spaces",
          description:
            "Organize work by team so everyone has the context they need.",
        },
        {
          icon: <Mail className="size-4" />,
          title: "Simple Invitations",
          description:
            "Join existing teams with one click when a manager invites you.",
        },
        {
          icon: <FolderKanban className="size-4" />,
          title: "Structured Delivery",
          description:
            "Track projects from early planning to active work and completion.",
        },
      ]}
      cardTitle="Create your account"
      cardDescription="Get started with your work email in under a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-primary hover:underline"
          >
            Sign in instead
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthWrapper>
  );
}
