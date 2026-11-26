import { z } from "zod";

export const inviteUserSchema = z.object({
  email: z.string().trim().email("Enter a valid registered user email"),
});

export type InviteUserFormValues = z.infer<typeof inviteUserSchema>;
