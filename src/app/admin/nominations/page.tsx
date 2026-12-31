import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getPublicNominations } from "@/lib/store";
import { AdminShell } from "@/components/admin/AdminShell";
import { NominationsManager } from "@/components/admin/NominationsManager";

export const dynamic = "force-dynamic";

export default async function AdminNominationsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  const nominations = await getPublicNominations();

  return (
    <AdminShell username={admin.username}>
      <NominationsManager initialNominations={nominations} />
    </AdminShell>
  );
}
