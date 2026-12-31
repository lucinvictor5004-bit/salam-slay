import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getAdminResults } from "@/lib/store";
import { AdminShell } from "@/components/admin/AdminShell";
import { ResultsDashboard } from "@/components/admin/ResultsDashboard";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  const results = await getAdminResults();

  return (
    <AdminShell username={admin.username}>
      <ResultsDashboard initialData={results} />
    </AdminShell>
  );
}
