import { useCallback, useEffect, useState } from "react";
import { getComposition } from "@/api/formulas";
import { toast } from "@/components/ui/toast";
import type { Composition } from "@/domain/composition";

// The composition of one version and its changes (US-03; FR-07, FR-08). Every change is saved at
// once (spec Clarifications): the page shows the composition the mock answered; a failed change
// is reported by toast and leaves the composition as it was.

export type CompositionLoad = { status: "loading" } | { status: "failed" } | { status: "ready"; composition: Composition };

export interface CompositionState {
  load: CompositionLoad;
  retry: () => void;
  /**
   * Runs a change and shows its answer. A refusal the caller wants to show at a field is rethrown
   * when `rethrow` says so; any other failure becomes a toast. Resolves true when it was saved.
   */
  apply: (change: () => Promise<Composition>, options?: { rethrow?: (error: unknown) => boolean }) => Promise<boolean>;
}

/** `version`: the key of the version ("3A"), or null when no composition is to be loaded (marketing). */
export function useComposition(number: string, version: string | null): CompositionState {
  const [attempt, setAttempt] = useState(0);
  // The answer belongs to the version and attempt it was asked for; another key is still loading.
  const key = `${number}/${version}/${attempt}`;
  const [result, setResult] = useState<{ key: string; load: CompositionLoad } | null>(null);
  const load: CompositionLoad = result?.key === key ? result.load : { status: "loading" };

  useEffect(() => {
    if (version === null) return;
    let live = true;
    getComposition(number, version).then(
      (composition) => live && setResult({ key, load: { status: "ready", composition } }),
      () => live && setResult({ key, load: { status: "failed" } }),
    );
    return () => {
      live = false;
    };
  }, [number, version, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const apply = useCallback<CompositionState["apply"]>(async (change, options) => {
    try {
      const composition = await change();
      setResult({ key, load: { status: "ready", composition } });
      return true;
    } catch (error) {
      if (options?.rethrow?.(error)) throw error;
      toast.add({ title: "Nie udało się zapisać zmiany", description: "Skład pozostał bez zmian. Spróbuj ponownie.", type: "error" });
      return false;
    }
  }, [key]);

  return { load, retry, apply };
}
