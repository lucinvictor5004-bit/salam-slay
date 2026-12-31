import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getPublicSettings } from "@/lib/store";
import { AdminShell } from "@/components/admin/AdminShell";
import { SettingsManager } from "@/components/admin/SettingsManager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  const settings = await getPublicSettings();

  return (
    <AdminShell username={admin.username}>
      <SettingsManager initialSettings={settings} />
    </AdminShell>
  );
}
