"use client";

import { useEffect, useRef, type ChangeEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Save, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { useAppDispatch, useAppSelector } from "@/store";
import { setRealtimeNotificationsEnabled } from "@/store/slices/preferences.slice";
import { useCurrentUser, useUpdateProfile } from "../hooks/use-auth";
import {
  updateProfileSchema,
  type UpdateProfileFormValues,
} from "../schemas/auth.schema";

const GENDER_OPTIONS = [
  { value: "unspecified", label: "Prefer not to say" },
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "non-binary", label: "Non-binary" },
  { value: "other", label: "Other" },
] as const;

function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Unable to read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format"));
      img.onload = () => {
        const maxSize = 256;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not available"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/webp", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AccountSettingsCard() {
  const dispatch = useAppDispatch();
  const preferences = useAppSelector((state) => state.preferences);
  const meQuery = useCurrentUser();
  const updateProfileMutation = useUpdateProfile();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const user = meQuery.data;

  const form = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      fullName: "",
      avatarUrl: "",
      gender: "unspecified",
      dateOfBirth: "",
      phone: "",
      jobTitle: "",
      location: "",
      bio: "",
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        fullName: user.fullName ?? "",
        avatarUrl: user.avatarUrl ?? "",
        gender: user.gender || "unspecified",
        dateOfBirth: user.dateOfBirth ?? "",
        phone: user.phone ?? "",
        jobTitle: user.jobTitle ?? "",
        location: user.location ?? "",
        bio: user.bio ?? "",
      });
    }
  }, [user, form]);

  if (!user) {
    return (
      <p className="text-sm text-muted-foreground">
        Loading your account profile...
      </p>
    );
  }

  const avatarPreview = form.watch("avatarUrl");
  const currentGender = form.watch("gender") || "unspecified";
  const currentGenderLabel =
    GENDER_OPTIONS.find((opt) => opt.value === currentGender)?.label ??
    "Prefer not to say";

  async function handleAvatarUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (PNG, JPG, WebP)");
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      form.setValue("avatarUrl", dataUrl, { shouldDirty: true });
      toast.success("Avatar ready — save profile to apply");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not process image",
      );
    } finally {
      e.target.value = "";
    }
  }

  async function onSubmitProfile(values: UpdateProfileFormValues) {
    try {
      await updateProfileMutation.mutateAsync({
        fullName: values.fullName,
        avatarUrl: values.avatarUrl?.trim() ? values.avatarUrl.trim() : null,
        gender:
          values.gender && values.gender !== "unspecified"
            ? values.gender
            : null,
        dateOfBirth: values.dateOfBirth?.trim()
          ? values.dateOfBirth.trim()
          : null,
        phone: values.phone?.trim() ? values.phone.trim() : null,
        jobTitle: values.jobTitle?.trim() ? values.jobTitle.trim() : null,
        location: values.location?.trim() ? values.location.trim() : null,
        bio: values.bio?.trim() ? values.bio.trim() : null,
      });
      toast.success("Profile updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Personal Profile &amp; Avatar</CardTitle>
          <CardDescription>
            Update your profile picture and personal details visible across your
            workspace.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={form.handleSubmit(onSubmitProfile)}
            className="space-y-6"
            noValidate
          >
            {/* Avatar Section */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-muted/20 p-4">
              <div className="flex items-center gap-4">
                <UserAvatar
                  fullName={form.watch("fullName") || user.fullName}
                  email={user.email}
                  avatarUrl={avatarPreview || null}
                  size="lg"
                  className="size-16 text-base"
                />
                <div className="space-y-1">
                  <p className="text-base font-semibold">
                    {form.watch("fullName") || user.fullName}
                  </p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                  <Badge variant="secondary" className="capitalize">
                    {user.role === "member" ? "User" : user.role}
                  </Badge>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Camera className="size-3.5" />
                  <span>Change Avatar</span>
                </Button>
                {avatarPreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      form.setValue("avatarUrl", "", { shouldDirty: true })
                    }
                  >
                    <Trash2 className="size-3.5 text-destructive" />
                    <span>Remove</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Personal Details Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-fullName">Full name</Label>
                <Input
                  id="profile-fullName"
                  aria-invalid={Boolean(form.formState.errors.fullName)}
                  {...form.register("fullName")}
                />
                {form.formState.errors.fullName && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-jobTitle">Job title / Role focus</Label>
                <Input
                  id="profile-jobTitle"
                  placeholder="Product Designer, Engineering Lead..."
                  {...form.register("jobTitle")}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select
                  value={currentGender}
                  onValueChange={(val) => {
                    if (val) form.setValue("gender", val, { shouldDirty: true });
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue>{currentGenderLabel}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {GENDER_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-dob">Date of birth</Label>
                <Input
                  id="profile-dob"
                  type="date"
                  {...form.register("dateOfBirth")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Phone number</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  placeholder="+1 (555) 234-5678"
                  {...form.register("phone")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-location">Location / Timezone</Label>
                <Input
                  id="profile-location"
                  placeholder="San Francisco, CA"
                  {...form.register("location")}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-bio">About / Bio</Label>
              <Textarea
                id="profile-bio"
                placeholder="Share a short note about your role, focus areas, or working hours..."
                {...form.register("bio")}
              />
              {form.formState.errors.bio && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.bio.message}
                </p>
              )}
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={updateProfileMutation.isPending}
              >
                <Save className="size-4" />
                <span>
                  {updateProfileMutation.isPending
                    ? "Saving Profile..."
                    : "Save Profile"}
                </span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
          <CardDescription>
            Choose how live alerts behave in your workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Instant Notifications</p>
              <p className="text-xs text-muted-foreground">
                Show live updates as soon as teammates invite you or make
                changes.
              </p>
            </div>
            <Switch
              checked={preferences.realtimeNotificationsEnabled}
              onCheckedChange={(checked) =>
                dispatch(setRealtimeNotificationsEnabled(checked))
              }
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
