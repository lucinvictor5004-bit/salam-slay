import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getSuspiciousActivity } from "@/lib/store";
import { AdminShell } from "@/components/admin/AdminShell";
import { SuspiciousManager } from "@/components/admin/SuspiciousManager";

export const dynamic = "force-dynamic";

export default async function AdminSuspiciousPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  const data = await getSuspiciousActivity();

  return (
    <AdminShell username={admin.username}>
      <SuspiciousManager initialData={data} />
    </AdminShell>
  );
}
