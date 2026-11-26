"use client";

import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/api/api-error";
import { APP_ROUTES } from "@/lib/constants/routes";
import { useCreateTeam } from "../hooks/use-teams";
import {
  createTeamSchema,
  type CreateTeamFormValues,
} from "../schemas/teams.schema";

export function CreateTeamForm() {
  const router = useRouter();
  const createTeamMutation = useCreateTeam();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateTeamFormValues>({
    resolver: zodResolver(createTeamSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  async function onSubmit(values: CreateTeamFormValues) {
    try {
      const created = await createTeamMutation.mutateAsync({
        name: values.name,
        description: values.description || undefined,
      });
      toast.success("Team created successfully");
      router.push(APP_ROUTES.teams.detail(created.id));
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to create team"));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="team-name">Team name</Label>
        <Input
          id="team-name"
          placeholder="Platform Engineering"
          aria-invalid={Boolean(errors.name)}
          {...register("name")}
        />
        {errors.name && (
          <p className="text-xs text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="team-description">Description</Label>
        <Textarea
          id="team-description"
          placeholder="Core backend services, infrastructure, and reliability..."
          aria-invalid={Boolean(errors.description)}
          {...register("description")}
        />
        {errors.description && (
          <p className="text-xs text-destructive">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push(APP_ROUTES.teams.list)}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={createTeamMutation.isPending}>
          {createTeamMutation.isPending ? "Creating..." : "Create Team"}
        </Button>
      </div>
    </form>
  );
}
