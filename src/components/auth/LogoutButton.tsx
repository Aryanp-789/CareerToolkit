import { signOut } from "@/lib/auth/actions";

export function LogoutButton({
  variant = "button",
  menuItem = false,
}: {
  variant?: "button" | "link";
  menuItem?: boolean;
}) {
  const linkStyle = variant === "link"
    ? { background: "none", border: 0, padding: 0, color: "inherit", font: "inherit", cursor: "pointer" }
    : undefined;
  return (
    <form action={signOut} role={menuItem ? "none" : undefined} style={{ display: "inline" }}>
      <button
        className={variant === "button" ? "btn secondary" : undefined}
        type="submit"
        style={linkStyle}
        role={menuItem ? "menuitem" : undefined}
        tabIndex={menuItem ? -1 : undefined}
      >
        Log out
      </button>
    </form>
  );
}
