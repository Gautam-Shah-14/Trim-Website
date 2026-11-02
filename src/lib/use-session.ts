"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "./api-client";
import type { SessionInfo } from "./types";

export type SessionState = { status: "loading" } | { status: "anonymous" } | { status: "ready"; session: SessionInfo };

/** Reads the signed session context from the BFF (never the tokens). */
export function useSession() {
  const router = useRouter();
  const [state, setState] = useState<SessionState>({ status: "loading" });
  useEffect(() => {
    let cancelled = false;
    api<SessionInfo | null>("session", { prefix: "/api/auth" })
      .then((s) => !cancelled && setState(s ? { status: "ready", session: s } : { status: "anonymous" }))
      .catch(() => !cancelled && setState({ status: "anonymous" }));
    return () => {
      cancelled = true;
    };
  }, []);
  const logout = useCallback(async () => {
    try {
      await api("logout", { method: "POST", prefix: "/api/auth", body: {} });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }, [router]);
  return { state, logout };
}
