import { z } from "zod";

export type AuthField = "name" | "email" | "password" | "confirmPassword";

export type AuthFormState = {
  error?: string;
  message?: string;
  fieldErrors?: Partial<Record<AuthField, string>>;
};

const emailField = z.string().trim().email("Enter a valid email address.");

const passwordField = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Password must be 72 characters or fewer.");

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name.").max(80, "Name must be 80 characters or fewer."),
    email: emailField,
    password: passwordField,
    confirmPassword: z.string().min(1, "Re-enter your password."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z
  .object({
    password: passwordField,
    confirmPassword: z.string().min(1, "Re-enter your password."),
  })
  .refine((value) => value.password === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export function zodFieldErrors(error: z.ZodError): AuthFormState["fieldErrors"] {
  const fieldErrors: NonNullable<AuthFormState["fieldErrors"]> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if ((key === "name" || key === "email" || key === "password" || key === "confirmPassword") && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export function mapAuthError(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) return "Email or password is incorrect.";
  if (lower.includes("email not confirmed")) return "Confirm your email before logging in.";
  if (lower.includes("already registered") || lower.includes("already been registered")) {
    return "An account with this email already exists. Log in instead.";
  }
  if (lower.includes("should be different") || lower.includes("same as the old")) {
    return "Choose a password you have not used before.";
  }
  if (lower.includes("at least") || lower.includes("too short") || lower.includes("weak") || lower.includes("pwned")) {
    return "Choose a stronger password of at least 8 characters.";
  }
  if (lower.includes("rate limit") || lower.includes("too many") || lower.includes("security purposes")) {
    return "Too many attempts. Wait a moment and try again.";
  }
  if (lower.includes("redirect") && (lower.includes("not allowed") || lower.includes("invalid"))) {
    return "Supabase rejected the signup callback URL. Allow the local callback URL in Supabase Authentication settings.";
  }
  if (lower.includes("signup is disabled") || lower.includes("signups not allowed")) {
    return "Account registration is disabled in Supabase Authentication settings.";
  }
  if (lower.includes("database error saving new user")) {
    return "Supabase could not finish creating the account. Check the Supabase Auth logs for the database error.";
  }
  if (lower.includes("unable to validate email") || lower.includes("invalid email")) return "Enter a valid email address.";
  return "Something went wrong. Please try again.";
}

export const RESET_EMAIL_MESSAGE = "If an account exists for that email, we sent a password reset link.";
