"use client";

import React from "react";
import { useWorkspace } from "@/components/shell/workspace-context";
import JarvisPanel from "@/components/jarvis/jarvis-panel";

export default function JarvisAssistantPage() {
  const { business } = useWorkspace();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-50">Jarvis AI Business Assistant</h1>
        <p className="text-xs text-slate-400">
          Voice &amp; text assistant grounded in {business.name}&apos;s live data, NEXBIZ navigation commands, and general intelligence.
        </p>
      </div>
      <JarvisPanel mode="full" businessName={business.name} />
    </div>
  );
}
