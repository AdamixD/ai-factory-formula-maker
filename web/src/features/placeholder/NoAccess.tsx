import { ShieldXIcon } from "lucide-react";
import { ButtonLink } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { EmptyState } from "@/components/blocks/states";

/** A screen the signed-in role may not view (FR-20): say so and lead back to the formulas. */
export function NoAccess() {
  return (
    <PageContainer>
      <PageHeader title="Brak dostępu" />
      <EmptyState
        icon={<ShieldXIcon />}
        title="Ten ekran jest niedostępny dla Twojej roli"
        description="Jeśli potrzebujesz do niego dostępu, poproś o to kierownika działu R&D."
        action={<ButtonLink to="/formulas">Przejdź do receptur</ButtonLink>}
      />
    </PageContainer>
  );
}
