import React from "react";
import { notFound } from "next/navigation";
import { getPublicNominations, getPublicSettings } from "@/lib/store";
import { NominationPageClient } from "@/components/sections/NominationPageClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function NominationDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const [nominations, settings] = await Promise.all([
    getPublicNominations(),
    getPublicSettings(),
  ]);

  const idx = nominations.findIndex((n) => n.slug === slug);
  if (idx === -1) notFound();

  const nomination = nominations[idx]!;
  const next = nominations[(idx + 1) % nominations.length] ?? null;

  return (
    <NominationPageClient
      nomination={nomination}
      nextNomination={next ? { slug: next.slug, title: next.title } : null}
      totalNominations={nominations.length}
      settings={settings}
    />
  );
}
