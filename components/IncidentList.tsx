"use client";

import { useCallback, useEffect, useState } from "react";
import type { Incident } from "@/lib/types";
import IncidentCard from "./IncidentCard";
import IncidentFilter from "./IncidentFilter";

interface Props {
  incidents: Incident[];
  canManage?: boolean;
}

export default function IncidentList({ incidents, canManage }: Props) {
  const [selectedVector, setSelectedVector] = useState("all");
  const [rows, setRows] = useState(incidents);

  useEffect(() => {
    setRows(incidents);
  }, [incidents]);

  const incidentCategories = Array.from(
    new Set(rows.map((i) => i.attack_vector).filter(Boolean))
  );

  const filtered =
    selectedVector === "all"
      ? rows
      : rows.filter((i) => i.attack_vector === selectedVector);

  const onIncidentUpdated = useCallback((patch: { id: string; hidden?: boolean }) => {
    setRows((prev) =>
      prev.map((i) =>
        i.id === patch.id ? { ...i, hidden: patch.hidden ?? i.hidden } : i
      )
    );
  }, []);

  const onIncidentRemoved = useCallback((id: string) => {
    setRows((prev) => prev.filter((i) => i.id !== id));
  }, []);

  return (
    <div>
      <IncidentFilter
        selected={selectedVector}
        onChange={setSelectedVector}
        total={rows.length}
        categories={incidentCategories}
        incidents={rows}
      />

      {filtered.length === 0 ? (
        <div className="py-20 text-center text-sm text-base-content/45">
          해당 공격 유형의 인시던트가 없습니다.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((incident) => (
            <IncidentCard
              key={incident.id}
              incident={incident}
              canManage={canManage}
              onIncidentUpdated={onIncidentUpdated}
              onIncidentRemoved={onIncidentRemoved}
            />
          ))}
        </div>
      )}
    </div>
  );
}
