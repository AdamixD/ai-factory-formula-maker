import type { ReactNode } from "react";

// One term and its value in a details page's description list (<dl>), shared by the features.
export function DefinitionRow({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-3 sm:gap-4">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  );
}
