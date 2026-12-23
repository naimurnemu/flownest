"use client";

import { useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Kanban, Plus, X } from "lucide-react";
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

const SUGGESTED_SECTIONS = [
  "Backlog",
  "To Do",
  "In Progress",
  "In Review",
  "QA Testing",
  "Done",
] as const;

export function CreateTeamForm() {
  const router = useRouter();
  const createTeamMutation = useCreateTeam();
  const [sectionDraft, setSectionDraft] = useState("");

  const form = useForm<CreateTeamFormValues>({
    resolver: zodResolver(createTeamSchema),
    defaultValues: {
      name: "",
      description: "",
      boardSections: [],
    },
  });

  const sections = form.watch("boardSections");

  function addSection(rawName: string) {
    const trimmed = rawName.trim();
    if (!trimmed) return;

    const exists = sections.some(
      (existing) => existing.toLowerCase() === trimmed.toLowerCase(),
    );
    if (exists) {
      toast.error(`"${trimmed}" is already added`);
      return;
    }

    form.setValue("boardSections", [...sections, trimmed], {
      shouldValidate: true,
      shouldDirty: true,
    });
    setSectionDraft("");
  }

  function removeSection(index: number) {
    form.setValue(
      "boardSections",
      sections.filter((_, i) => i !== index),
      { shouldValidate: true, shouldDirty: true },
    );
  }

  function moveSection(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= sections.length) return;
    const copy = [...sections];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, item);
    form.setValue("boardSections", copy, {
      shouldValidate: true,
      shouldDirty: true,
    });
  }

  function handleDraftKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      addSection(sectionDraft);
    }
  }

  async function onSubmit(values: CreateTeamFormValues) {
    try {
      const created = await createTeamMutation.mutateAsync({
        name: values.name,
        description: values.description || undefined,
        boardSections: values.boardSections,
      });
      toast.success("Team and board sections created");
      router.push(APP_ROUTES.teams.detail(created.id));
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Unable to create team"));
    }
  }

  const remainingSuggestions = SUGGESTED_SECTIONS.filter(
    (suggestion) =>
      !sections.some((s) => s.toLowerCase() === suggestion.toLowerCase()),
  );

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-5"
      noValidate
    >
      <div className="space-y-1.5">
        <Label htmlFor="team-name">Team name</Label>
        <Input
          id="team-name"
          placeholder="Platform Engineering"
          aria-invalid={Boolean(form.formState.errors.name)}
          {...form.register("name")}
        />
        {form.formState.errors.name && (
          <p className="text-xs text-destructive">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="team-description">Description</Label>
        <Textarea
          id="team-description"
          placeholder="Core backend services, infrastructure, and reliability..."
          aria-invalid={Boolean(form.formState.errors.description)}
          {...form.register("description")}
        />
        {form.formState.errors.description && (
          <p className="text-xs text-destructive">
            {form.formState.errors.description.message}
          </p>
        )}
      </div>

      {/* Required Dynamic Board Sections Builder */}
      <div className="space-y-3 rounded-2xl border bg-muted/20 p-4">
        <div className="space-y-0.5">
          <Label
            htmlFor="team-board-section-input"
            className="flex items-center gap-1.5"
          >
            <Kanban className="size-4 text-primary" />
            <span>Board Sections (Required)</span>
          </Label>
          <p className="text-xs text-muted-foreground">
            Define the workflow columns that will appear on this team&apos;s
            board in order from start to completion.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            id="team-board-section-input"
            value={sectionDraft}
            onChange={(e) => setSectionDraft(e.target.value)}
            onKeyDown={handleDraftKeyDown}
            placeholder="e.g. Planning, In Development, QA, Done..."
            aria-invalid={Boolean(form.formState.errors.boardSections)}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => addSection(sectionDraft)}
          >
            <Plus className="size-4" />
            <span>Add Section</span>
          </Button>
        </div>

        {remainingSuggestions.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground">
              Quick add:
            </span>
            {remainingSuggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => addSection(suggestion)}
                className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                <Plus className="size-2.5" />
                <span>{suggestion}</span>
              </button>
            ))}
          </div>
        )}

        {sections.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-background/60 p-3 text-center text-xs text-muted-foreground">
            No sections added yet. Add at least one board section to create this
            team.
          </div>
        ) : (
          <div className="space-y-1.5">
            {sections.map((section, idx) => (
              <div
                key={section}
                className="flex items-center justify-between rounded-xl border bg-background px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2 font-medium">
                  <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                    {idx + 1}
                  </span>
                  <span>{section}</span>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    aria-label="Move section earlier"
                  >
                    <ArrowUp className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={idx === sections.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    aria-label="Move section later"
                  >
                    <ArrowDown className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => removeSection(idx)}
                    aria-label={`Remove ${section}`}
                  >
                    <X className="size-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {form.formState.errors.boardSections && (
          <p className="text-xs text-destructive">
            {form.formState.errors.boardSections.message}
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
