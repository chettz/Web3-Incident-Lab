import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import type { Incident } from "@/lib/types";
import IncidentDetail from "@/components/IncidentDetail";
import { ADMIN_COOKIE_NAME, hasAdminSession } from "@/lib/admin-auth";

interface Props {
  params: Promise<{ id: string }>;
}

async function getIncident(id: string): Promise<Incident | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("incidents")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return data as Incident;
}

async function getCategories(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("attack_vector_categories")
    .select("name")
    .order("created_at", { ascending: true });
  return data?.map((d: { name: string }) => d.name) ?? [];
}

export default async function IncidentPage({ params }: Props) {
  const { id } = await params;
  const [incident, categories] = await Promise.all([
    getIncident(id),
    getCategories(),
  ]);

  if (!incident) notFound();

  const cookieStore = await cookies();
  const canManage = await hasAdminSession(
    cookieStore.get(ADMIN_COOKIE_NAME)?.value
  );

  return <IncidentDetail incident={incident} categories={categories} canManage={canManage} />;
}
