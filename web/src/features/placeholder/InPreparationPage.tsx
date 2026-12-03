import { ConstructionIcon } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { EmptyState } from "@/components/blocks/states";

/** The text of a screen or a part of one that a later step of the prototype builds. */
export function InPreparation({ description }: { description: string }) {
  return <EmptyState icon={<ConstructionIcon />} title="Ekran w przygotowaniu" description={description} />;
}

/** A screen of the menu that a later step of the prototype builds (US-01: raw materials, the ingredient dictionary). */
export function InPreparationPage({ title, description, inPreparation }: { title: string; description: string; inPreparation: string }) {
  return (
    <PageContainer>
      <PageHeader title={title} description={description} />
      <InPreparation description={inPreparation} />
    </PageContainer>
  );
}
