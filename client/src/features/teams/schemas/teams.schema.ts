import { z } from "zod";

export const createTeamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Team name must be at least 2 characters")
    .max(100, "Team name must be 100 characters or fewer"),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer")
    .optional(),
  boardSections: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Section name cannot be empty")
        .max(50, "Section name must be 50 characters or fewer"),
    )
    .min(1, "Add at least one board section for this team")
    .max(15, "Maximum 15 board sections allowed"),
});

export type CreateTeamFormValues = z.infer<typeof createTeamSchema>;
