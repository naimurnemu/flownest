import { z } from "zod";

export const projectFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters")
    .max(100, "Project name must be 100 characters or fewer"),
  status: z.enum(["pending", "active", "completed"]),
});

export type ProjectFormValues = z.infer<typeof projectFormSchema>;
