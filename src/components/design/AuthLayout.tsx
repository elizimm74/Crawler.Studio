import type { ReactNode } from "react";

export default function AuthLayout({ title, description, children }: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="study-auth">
      <div className="study-auth-photo" aria-hidden="true" />
      <section className="study-auth-form">
        <h1 className="study-title">{title}</h1>
        <p className="mt-4 text-muted">{description}</p>
        <div className="mt-8">{children}</div>
      </section>
    </div>
  );
}
