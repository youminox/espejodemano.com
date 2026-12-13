"use client";

import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT, ADSENSE_INARTICLE_SLOT } from "@/lib/site";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export default function AdSenseInArticle({
  slot = ADSENSE_INARTICLE_SLOT,
}: {
  slot?: string;
}) {
  const insRef = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    const el = insRef.current;
    if (!el) return;
    if (el.getAttribute("data-adsbygoogle-status")) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore if AdSense is blocked or already initialized
    }
  }, [slot]);

  return (
    <div className="my-7 overflow-hidden">
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: "block", textAlign: "center" }}
        data-ad-layout="in-article"
        data-ad-format="fluid"
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
      />
    </div>
  );
}
