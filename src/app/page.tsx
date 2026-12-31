import React from "react";
import { PREVIEW_ABOUT_SLIDES, PREVIEW_FAQ } from "@/data/mock-award";
import { getPublicNominations, getPublicSettings } from "@/lib/store";
import { HomeClient } from "@/components/sections/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [settings, nominations] = await Promise.all([
    getPublicSettings(),
    getPublicNominations(),
  ]);

  return (
    <HomeClient
      settings={settings}
      nominations={nominations}
      aboutSlides={PREVIEW_ABOUT_SLIDES}
      faqItems={PREVIEW_FAQ}
    />
  );
}
