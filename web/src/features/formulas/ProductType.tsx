import { useState } from "react";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";
import { Button } from "@/components/ui/button";
import type { ProductType as Type } from "@/domain/formula";
import { PRODUCT_TYPE_TERM } from "./labels";

// The product type of the chosen version (US-04; FR-27, BR-11; spec FR-008, research R7): read
// only, or for the author of a draft "Zmień typ produktu", which proposes the other type and asks
// first; the limit check follows at once.

const OTHER: Record<Type, Type> = { leave_on: "rinse_off", rinse_off: "leave_on" };

/** `version`: the version's name, such as "v3 A" (US-06). */
export function ProductType({ type, version, onChange }: { type: Type; version: string; onChange?: (type: Type) => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const next = OTHER[type];
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <p>
        <span className="text-muted-foreground">Typ produktu:</span> <span className="font-medium">{PRODUCT_TYPE_TERM[type]}</span>
      </p>
      {onChange ? (
        <>
          <Button variant="outline" size="sm" onClick={() => setAsking(true)}>
            Zmień typ produktu
          </Button>
          <ConfirmDialog
            open={asking}
            onOpenChange={setAsking}
            title={`Zmienić typ produktu ${version} na ${PRODUCT_TYPE_TERM[next]}?`}
            description={`Wersja ${version} zmieni typ z ${PRODUCT_TYPE_TERM[type]} na ${PRODUCT_TYPE_TERM[next]}. Limity składników zostaną sprawdzone dla typu ${PRODUCT_TYPE_TERM[next]}. Typ można później zmienić z powrotem.`}
            confirmLabel="Zmień typ produktu"
            onConfirm={() => onChange(next)}
          />
        </>
      ) : null}
    </div>
  );
}
