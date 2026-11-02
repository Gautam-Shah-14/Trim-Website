import type { InputHTMLAttributes, ReactNode } from "react";

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "name"> {
  id: string;
  name: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  as?: "input" | "textarea";
  rows?: number;
}

/** Accessible labelled field: label, hint and error are programmatically associated with the control. */
export function Field({ id, name, label, error, hint, as = "input", rows, required, ...rest }: FieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  const common = { id, name, className: "input", "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, "aria-required": required || undefined };
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {as === "textarea" ? (
        <textarea {...common} rows={rows ?? 5} {...(rest as object)} />
      ) : (
        <input {...common} {...rest} />
      )}
      {hint && <span id={`${id}-hint`} className="hint">{hint}</span>}
      {error && (
        <span id={`${id}-err`} className="error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
