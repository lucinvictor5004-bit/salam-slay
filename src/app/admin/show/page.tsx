import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getAdminResults, getPublicSettings } from "@/lib/store";
import { CeremonyShowClient } from "@/components/show/CeremonyShowClient";

export const dynamic = "force-dynamic";

export default async function AdminShowPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login");

  const [results, settings] = await Promise.all([
    getAdminResults(),
    getPublicSettings(),
  ]);

  return (
    <CeremonyShowClient
      nominations={results.nominations}
      showPercentagesDefault={settings.showPercentagesInCeremony}
      ceremonyDateLabel={settings.ceremonyDateLabel}
    />
  );
}
