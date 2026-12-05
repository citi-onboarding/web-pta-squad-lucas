import type { ReactNode } from "react";

type CardSectionProps = {
  title: string;
  children: ReactNode;
  className?: string;
};

export function CardSection({
  title,
  children,
  className = "flex flex-col gap-3",
}: CardSectionProps) {
  return (
    <section className={className}>
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}
