"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Link2Off } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { APP_ROUTES } from "@/lib/constants/routes";
import { useResetPassword } from "../hooks/use-auth";
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from "../schemas/auth.schema";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token") ?? "";

  const resetMutation = useResetPassword();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: tokenFromUrl,
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (tokenFromUrl) {
      setValue("token", tokenFromUrl);
    }
  }, [tokenFromUrl, setValue]);

  if (!tokenFromUrl) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border bg-muted/35 p-5 text-center space-y-2.5">
          <div className="mx-auto flex size-11 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Link2Off className="size-5" />
          </div>
          <h3 className="text-base font-semibold">Reset link required</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Please open the password reset link sent to your email inbox, or
            request a fresh link below.
          </p>
        </div>

        <Link href={APP_ROUTES.forgotPassword} className="block">
          <Button className="w-full">Request a new reset link</Button>
        </Link>
      </div>
    );
  }

  async function onSubmit(values: ResetPasswordFormValues) {
    try {
      const res = await resetMutation.mutateAsync({
        token: values.token,
        newPassword: values.newPassword,
      });
      toast.success(res.message);
      router.push(APP_ROUTES.login);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to update password"));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <input type="hidden" {...register("token")} />

      <div className="space-y-1.5">
        <Label htmlFor="reset-newPassword">New password</Label>
        <div className="relative">
          <Input
            id="reset-newPassword"
            type={showPassword ? "text" : "password"}
            placeholder="At least 8 characters"
            className="pr-9"
            aria-invalid={Boolean(errors.newPassword)}
            {...register("newPassword")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
        {errors.newPassword && (
          <p className="text-xs text-destructive">
            {errors.newPassword.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reset-confirmPassword">Confirm new password</Label>
        <Input
          id="reset-confirmPassword"
          type={showPassword ? "text" : "password"}
          placeholder="Re-enter your new password"
          aria-invalid={Boolean(errors.confirmPassword)}
          {...register("confirmPassword")}
        />
        {errors.confirmPassword && (
          <p className="text-xs text-destructive">
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      {resetMutation.isError && (
        <p className="text-xs text-destructive">
          {getApiErrorMessage(resetMutation.error)}
        </p>
      )}

      <Button
        type="submit"
        className="w-full"
        disabled={resetMutation.isPending}
      >
        {resetMutation.isPending ? "Updating password..." : "Update password"}
      </Button>
    </form>
  );
}
