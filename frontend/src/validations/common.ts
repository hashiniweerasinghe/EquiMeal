import { z } from "zod";

export const nonEmptyStringSchema = z.string().trim().min(1, "This field is required");

export const emailSchema = z.string().trim().pipe(z.email("Please enter a valid email address"));
