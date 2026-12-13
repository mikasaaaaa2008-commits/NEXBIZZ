"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AppearanceSettings, DEFAULT_APPEARANCE } from "@/lib/appearance";
import { getDict, SupportedLang } from "@/lib/i18n";

export interface WorkspaceUser {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string | null;
  preferredLang: string;
  authProvider: string;
  isDemo: boolean;
}

export interface WorkspaceBusiness {
  id: string;
  name: string;
  slug: string;
  category: string;
  tagline: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  gstin: string;
  logoUrl: string | null;
  currency: string;
  isDemo: boolean;
  plan: string;
  appearance: AppearanceSettings;
  notificationPrefs: Record<string, boolean>;
}

interface WorkspaceContextValue {
  user: WorkspaceUser;
  business: WorkspaceBusiness;
  appearance: AppearanceSettings;
  lang: SupportedLang;
  dict: ReturnType<typeof getDict>;
  setAppearancePreview: (next: AppearanceSettings) => void;
  setLang: (lang: SupportedLang) => void;
  refreshWorkspace: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  initialUser,
  initialBusiness,
  children,
}: {
  initialUser: WorkspaceUser;
  initialBusiness: WorkspaceBusiness;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<WorkspaceUser>(initialUser);
  const [business, setBusiness] = useState<WorkspaceBusiness>(initialBusiness);
  const [appearance, setAppearance] = useState<AppearanceSettings>(
    initialBusiness.appearance || DEFAULT_APPEARANCE,
  );
  const [lang, setLang] = useState<SupportedLang>(
    initialUser.preferredLang === "hi"
      ? "hi"
      : initialUser.preferredLang === "dg"
        ? "dg"
        : "en",
  );

  const refreshWorkspace = useCallback(async () => {
    const res = await fetch("/api/auth/me");
    if (!res.ok) return;
    const data = await res.json();
    if (data.authenticated) {
      setUser(data.user);
      setBusiness(data.business);
      setAppearance(data.business.appearance || DEFAULT_APPEARANCE);
      setLang(
        data.user.preferredLang === "hi"
          ? "hi"
          : data.user.preferredLang === "dg"
            ? "dg"
            : "en",
      );
    }
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        user,
        business,
        appearance,
        lang,
        dict: getDict(lang),
        setAppearancePreview: setAppearance,
        setLang,
        refreshWorkspace,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
