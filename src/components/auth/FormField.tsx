export function FormField({
  label,
  name,
  type,
  error,
  autoComplete,
}: {
  label: string;
  name: string;
  type: string;
  error?: string;
  autoComplete: string;
}) {
  return (
    <label style={{ display: "grid", gap: 6 }}>
      <span style={{ fontWeight: 700, fontSize: 14 }}>{label}</span>
      <input name={name} type={type} autoComplete={autoComplete} aria-invalid={Boolean(error)} required />
      {error ? <span style={{ color: "#b91c1c", fontSize: 13 }}>{error}</span> : null}
    </label>
  );
}

export function FormStatus({ error, message }: { error?: string; message?: string }) {
  if (message) return <p className="notice" style={{ margin: 0 }}>{message}</p>;
  if (error) return <p style={{ color: "#b91c1c", margin: 0 }}>{error}</p>;
  return null;
}
