import LoginClient from "./LoginClient";

interface PageProps {
  searchParams: Promise<{ next?: string }>;
}

function safeNext(n: string | undefined): string {
  if (!n || !n.startsWith("/")) return "/ai-translate";
  return n;
}

export default async function AdminLoginPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  return <LoginClient redirectAfterLogin={safeNext(sp.next)} />;
}
