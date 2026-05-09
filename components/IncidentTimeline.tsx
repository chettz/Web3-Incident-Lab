"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Incident } from "@/lib/types";
import IncidentCard from "@/components/IncidentCard";
import IncidentFilter from "@/components/IncidentFilter";
import { TIMELINE_PAGE_SIZE } from "@/lib/incidents-query";

const DATE_COL_CLASS = "w-[5.25rem] sm:w-24 shrink-0";

function TimelineSkeleton() {
  return (
    <div className="relative" aria-busy>
      <div
        className="absolute top-5 bottom-5 w-px bg-base-300 left-[calc(5.25rem+0.75rem)] sm:left-[calc(6rem+0.75rem)]"
        aria-hidden
      />
      <ul className="relative m-0 list-none p-0">
        {Array.from({ length: 6 }).map((_, i) => (
          <li
            key={i}
            className="relative flex items-center pb-10 last:pb-2"
          >
            <div className={`${DATE_COL_CLASS} flex justify-end pr-2 sm:pr-3`}>
              <div className="h-3 w-14 animate-pulse rounded bg-base-200 sm:w-16" />
            </div>
            <div className="flex w-6 shrink-0 justify-center">
              <div className="h-3 w-3 rounded-full border-2 border-base-300 bg-base-100" />
            </div>
            <div className="flex min-w-0 flex-1 items-center pl-0.5">
              <div className="h-0.5 w-4 shrink-0 rounded-l-full bg-base-200 sm:w-7" />
              <div className="min-h-[5.5rem] flex-1 -ml-px rounded-r-lg rounded-bl-sm border border-base-200 bg-base-200/40 px-4 py-4 sm:px-5 sm:py-5">
                <div className="mb-3 h-4 w-3/4 max-w-md animate-pulse rounded bg-base-300" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-base-300" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function formatTimelineDate(incident: Incident): string {
  const raw = incident.incident_date?.trim() || incident.created_at;
  try {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

interface Props {
  initialItems: Incident[];
  totalCount: number;
  categories: string[];
  categoryCounts: Record<string, number>;
  canManage?: boolean;
}

export default function IncidentTimeline({
  initialItems,
  totalCount,
  categories,
  categoryCounts,
  canManage,
}: Props) {
  const [selected, setSelected] = useState("all");
  const [items, setItems] = useState<Incident[]>(initialItems);
  const [hasMore, setHasMore] = useState(initialItems.length === TIMELINE_PAGE_SIZE);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingFilter, setLoadingFilter] = useState(false);
  const [hasUserChangedFilter, setHasUserChangedFilter] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  function handleFilterChange(value: string) {
    setHasUserChangedFilter(true);
    setSelected(value);
  }

  useEffect(() => {
    if (!hasUserChangedFilter) return;

    let cancelled = false;
    (async () => {
      setLoadingFilter(true);
      try {
        const params = new URLSearchParams({
          limit: String(TIMELINE_PAGE_SIZE),
          offset: "0",
          attack_vector: selected,
        });
        const res = await fetch(`/api/incidents?${params}`);
        if (!res.ok) throw new Error("fetch failed");
        const data = (await res.json()) as { items: Incident[]; hasMore: boolean };
        if (cancelled) return;
        setItems(data.items);
        setHasMore(data.hasMore);
      } catch {
        if (!cancelled) {
          setItems([]);
          setHasMore(false);
        }
      } finally {
        if (!cancelled) setLoadingFilter(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selected, hasUserChangedFilter]);

  const loadMore = useCallback(async () => {
    if (loadingMore || loadingFilter || !hasMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({
        limit: String(TIMELINE_PAGE_SIZE),
        offset: String(items.length),
        attack_vector: selected,
      });
      const res = await fetch(`/api/incidents?${params}`);
      if (!res.ok) throw new Error("fetch failed");
      const data = (await res.json()) as { items: Incident[]; hasMore: boolean };
      setItems((prev) => [...prev, ...data.items]);
      setHasMore(data.hasMore);
    } catch {
      setHasMore(false);
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, items.length, loadingFilter, loadingMore, selected]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const ob = new IntersectionObserver(
      (entries) => {
        const [e] = entries;
        if (e?.isIntersecting) void loadMore();
      },
      { root: null, rootMargin: "200px 0px", threshold: 0 }
    );

    ob.observe(el);
    return () => ob.disconnect();
  }, [loadMore]);

  const onIncidentUpdated = useCallback((patch: { id: string; hidden?: boolean }) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === patch.id ? { ...i, hidden: patch.hidden ?? i.hidden } : i
      )
    );
  }, []);

  const onIncidentRemoved = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const incidentsStub: Incident[] = [];

  return (
    <div>
      <IncidentFilter
        selected={selected}
        onChange={handleFilterChange}
        total={totalCount}
        categories={categories}
        incidents={incidentsStub}
        categoryCounts={categoryCounts}
      />

      {loadingFilter ? (
        <TimelineSkeleton />
      ) : items.length === 0 ? (
        <div className="py-20 text-center text-sm text-base-content/45">
          해당 공격 유형의 인시던트가 없습니다.
        </div>
      ) : (
        <div className="relative">
          <div
            className="absolute top-5 bottom-5 w-px bg-base-300 left-[calc(5.25rem+0.75rem)] sm:left-[calc(6rem+0.75rem)]"
            aria-hidden
          />
          <ul className="relative m-0 list-none p-0">
            {items.map((incident) => (
              <li
                key={incident.id}
                className="relative flex items-center pb-10 last:pb-2"
              >
                <div
                  className={`${DATE_COL_CLASS} flex items-center justify-end self-center pr-2 sm:pr-3 text-[11px] sm:text-xs text-base-content/65 tabular-nums leading-snug`}
                  title={
                    incident.incident_date
                      ? "사고 발생일"
                      : "사고일 미입력 · 목록 정렬용 등록일"
                  }
                >
                  {formatTimelineDate(incident)}
                </div>
                <div className="relative z-[1] flex w-6 shrink-0 justify-center self-center">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full border-2 border-accent bg-base-100 shadow-sm ring-[3px] ring-accent/25"
                    aria-hidden
                  />
                </div>
                <div className="flex min-w-0 flex-1 items-center gap-0 pl-0.5">
                  <div
                    className="h-0.5 w-4 shrink-0 rounded-l-full bg-gradient-to-r from-accent/80 to-accent/45 sm:w-7"
                    aria-hidden
                  />
                  <div
                    className={[
                      "relative min-w-0 flex-1 -ml-px rounded-r-lg rounded-bl-sm border border-base-300",
                      "border-l-[3px] border-l-accent/50 bg-base-100 px-4 py-4 sm:px-5 sm:py-5",
                      "shadow-sm shadow-base-content/[0.06]",
                      "transition-[border-color,box-shadow] duration-150",
                      "[&:has(a:hover)]:border-base-300/90 [&:has(a:hover)]:border-l-accent [&:has(a:hover)]:shadow-md [&:has(a:hover)]:shadow-accent/10",
                    ].join(" ")}
                  >
                    <IncidentCard
                      incident={incident}
                      embedInTimeline
                      canManage={canManage}
                      onIncidentUpdated={onIncidentUpdated}
                      onIncidentRemoved={onIncidentRemoved}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div ref={sentinelRef} className="h-4 w-full" aria-hidden />

          {loadingMore && (
            <p className="pb-6 pt-2 text-center text-xs text-base-content/45">
              이전 해킹 사고 불러오는 중…
            </p>
          )}
        </div>
      )}
    </div>
  );
}
