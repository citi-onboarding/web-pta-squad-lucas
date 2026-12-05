import type { ReactNode } from "react";

type CardSectionProps = { title: string; children: ReactNode };

export function CardSection({ title, children }: CardSectionProps) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
