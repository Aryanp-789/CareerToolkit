"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUserContext } from "@/lib/auth/authorization";

const profileSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(80, "Name must be 80 characters or fewer."),
  phone: z.string().trim().max(30, "Phone number must be 30 characters or fewer."),
});

export type ProfileActionState = { error?: string; message?: string; fieldError?: string };

export async function updateProfileAction(
  _state: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const identity = await getUserContext();
  if (!identity.authenticated) return { error: "Sign in to update your profile." };

  const parsed = profileSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
  });
  if (!parsed.success) {
    return {
      error: "Please correct your profile details.",
      fieldError: parsed.error.issues[0]?.message,
    };
  }

  const { error } = await identity.context.supabase
    .from("profiles")
    .update({ full_name: parsed.data.fullName, phone: parsed.data.phone || null })
    .eq("id", identity.context.user.id);
  if (error) {
    console.error("[profile:update] Profile update failed", { code: error.code });
    return { error: "Unable to update your profile right now." };
  }

  revalidatePath("/dashboard");
  return { message: "Profile updated." };
}
