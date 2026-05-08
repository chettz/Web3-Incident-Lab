"use client";

import { useState } from "react";
import type { Incident } from "@/lib/types";
import IncidentCard from "./IncidentCard";
import IncidentFilter from "./IncidentFilter";

interface Props {
  incidents: Incident[];
}

export default function IncidentList({ incidents }: Props) {
  const [selectedVector, setSelectedVector] = useState("all");

  // incidents에서 파생된 카테고리 (고유값, 빈 문자열 제외)
  const incidentCategories = Array.from(
    new Set(incidents.map((i) => i.attack_vector).filter(Boolean))
  );

  const filtered =
    selectedVector === "all"
      ? incidents
      : incidents.filter((i) => i.attack_vector === selectedVector);

  return (
    <div>
      <IncidentFilter
        selected={selectedVector}
        onChange={setSelectedVector}
        total={incidents.length}
        categories={incidentCategories}
        incidents={incidents}
      />

      {filtered.length === 0 ? (
        <div className="py-20 text-center text-sm text-base-content/45">
          해당 공격 유형의 인시던트가 없습니다.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((incident) => (
            <IncidentCard key={incident.id} incident={incident} />
          ))}
        </div>
      )}
    </div>
  );
}
