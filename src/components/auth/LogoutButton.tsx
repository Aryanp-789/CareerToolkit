import { signOut } from "@/lib/auth/actions";

export function LogoutButton({ variant = "button" }: { variant?: "button" | "link" }) {
  const linkStyle = variant === "link"
    ? { background: "none", border: 0, padding: 0, color: "inherit", font: "inherit", cursor: "pointer" }
    : undefined;
  return (
    <form action={signOut} style={{ display: "inline" }}>
      <button className={variant === "button" ? "btn secondary" : undefined} type="submit" style={linkStyle}>
        Log out
      </button>
    </form>
  );
}
