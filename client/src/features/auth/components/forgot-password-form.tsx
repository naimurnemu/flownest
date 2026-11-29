"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { useForgotPassword } from "../hooks/use-auth";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "../schemas/auth.schema";

export function ForgotPasswordForm() {
  const forgotMutation = useForgotPassword();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  async function onSubmit(values: ForgotPasswordFormValues) {
    try {
      const response = await forgotMutation.mutateAsync(values);
      setSubmittedEmail(values.email.trim());
      toast.success(
        response.message || "Password reset link sent to your email",
      );
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to send reset instructions"),
      );
    }
  }

  if (submittedEmail) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border bg-muted/35 p-5 text-center space-y-2.5">
          <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <MailCheck className="size-5" />
          </div>
          <h3 className="text-base font-semibold">Reset link sent</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            We&apos;ve sent a password reset link to{" "}
            <span className="font-medium text-foreground">{submittedEmail}</span>
            . Check your inbox—the link remains active for 15 minutes.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => setSubmittedEmail(null)}
        >
          Try another email address
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="forgot-email">Work email</Label>
        <Input
          id="forgot-email"
          type="email"
          placeholder="name@company.com"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email && (
          <p className="text-xs text-destructive">{errors.email.message}</p>
        )}
      </div>

      {forgotMutation.isError && (
        <p className="text-xs text-destructive">
          {getApiErrorMessage(forgotMutation.error)}
        </p>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={forgotMutation.isPending}
      >
        {forgotMutation.isPending ? "Sending reset link..." : "Send reset link"}
      </Button>
    </form>
  );
}
