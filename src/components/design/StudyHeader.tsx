import type { ReactNode } from "react";
import SimulationField from "./SimulationField";

export default function StudyHeader({ label, title, children, caption, field = "population" }: {
  label?: string;
  title: string;
  children?: ReactNode;
  caption?: string;
  field?: "population" | "contours" | "frames";
}) {
  return (
    <header className="study-header">
      <div className="study-header-copy">
        {label && <p className="study-label">{label}</p>}
        <h1 className="study-title">{title}</h1>
        {children}
      </div>
      <figure>
        <div className="study-graphic">
          <SimulationField field={field} />
        </div>
        {caption && <figcaption className="study-annotation">{caption}</figcaption>}
      </figure>
    </header>
  );
}
