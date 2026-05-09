"use client";

import { useCallback, type Dispatch, type SetStateAction } from "react";
import type { Incident } from "@/lib/types";

export function useIncidentMutationCallbacks(
  setItems: Dispatch<SetStateAction<Incident[]>>
) {
  const onIncidentUpdated = useCallback(
    (patch: { id: string; hidden?: boolean }) => {
      setItems((prev) =>
        prev.map((i) =>
          i.id === patch.id ? { ...i, hidden: patch.hidden ?? i.hidden } : i
        )
      );
    },
    [setItems]
  );

  const onIncidentRemoved = useCallback(
    (id: string) => {
      setItems((prev) => prev.filter((i) => i.id !== id));
    },
    [setItems]
  );

  return { onIncidentUpdated, onIncidentRemoved };
}
