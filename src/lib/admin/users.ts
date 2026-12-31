import { getAdminContext } from "@/lib/auth/authorization";
import { createAdminClient } from "@/lib/supabase/admin";

const USERS_PER_PAGE = 50;

export async function getAdminUsers(page: number) {
  const authorization = await getAdminContext();
  if (!authorization.authorized) {
    return { users: [], error: "Admin access is required.", hasNextPage: false };
  }

  try {
    const adminClient = createAdminClient();
    const { data, error } = await adminClient.auth.admin.listUsers({
      page,
      perPage: USERS_PER_PAGE,
    });
    if (error) {
      console.error("[admin:users] Supabase Auth Admin API request failed", {
        name: error.name,
        status: error.status,
        code: error.code,
      });
      return { users: [], error: "Unable to load registered users. Check server-side Supabase admin configuration.", hasNextPage: false };
    }

    const ids = data.users.map((user) => user.id);
    const { data: profiles, error: profileError } = ids.length
      ? await authorization.context.supabase
        .from("profiles")
        .select("id,full_name,role")
        .in("id", ids)
      : { data: [], error: null };
    if (profileError) {
      console.error("[admin:users] Profile lookup failed", { code: profileError.code });
      return { users: [], error: "Unable to load user profiles.", hasNextPage: false };
    }

    const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    return {
      users: data.users.map((user) => {
        const profile = profileById.get(user.id);
        return {
          id: user.id,
          email: user.email ?? "Email unavailable",
          fullName: profile?.full_name ?? user.user_metadata?.full_name ?? "—",
          role: profile?.role ?? "profile missing",
          createdAt: user.created_at,
        };
      }),
      error: null,
      hasNextPage: data.users.length === USERS_PER_PAGE,
    };
  } catch (error) {
    console.error("[admin:users] Server-side user listing is unavailable", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return { users: [], error: "Unable to load registered users. Check server-side Supabase admin configuration.", hasNextPage: false };
  }
}
