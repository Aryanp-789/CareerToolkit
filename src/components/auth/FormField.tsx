"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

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
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isPassword = type === "password";
  const input = (
    <input
      id={name}
      name={name}
      type={isPassword && passwordVisible ? "text" : type}
      autoComplete={autoComplete}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${name}-error` : undefined}
      required
    />
  );

  return (
    <div className="form-field">
      <label className="form-field-label" htmlFor={name}>{label}</label>
      {isPassword ? (
        <div className="password-field">
          {input}
          <button
            className="password-toggle"
            type="button"
            aria-label={passwordVisible ? "Hide password" : "Show password"}
            aria-pressed={passwordVisible}
            onClick={() => setPasswordVisible((visible) => !visible)}
          >
            {passwordVisible
              ? <EyeOff size={17} aria-hidden="true" />
              : <Eye size={17} aria-hidden="true" />}
          </button>
        </div>
      ) : input}
      {error ? <span className="form-error" id={`${name}-error`}>{error}</span> : null}
    </div>
  );
}

export function FormStatus({ error, message }: { error?: string; message?: string }) {
  if (message) return <p className="notice" role="status">{message}</p>;
  if (error) return <p className="form-status-error" role="alert">{error}</p>;
  return null;
}
