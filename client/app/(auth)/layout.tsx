"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layers } from "lucide-react";
import { useAppSelector } from "@/hooks/use-store";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { token, hydrated } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (hydrated && token) {
      router.replace("/dashboard");
    }
  }, [hydrated, token, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/20 px-4 py-12">
      <Link
        href="/"
        className="mb-8 flex items-center gap-2.5 text-lg font-semibold tracking-tight"
      >
        <div className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Layers className="size-4" />
        </div>
        <span>FlowNest</span>
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
