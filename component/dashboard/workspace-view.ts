"use client";

import { useSyncExternalStore } from "react";

export type WorkspaceView = "overview" | "schedule" | "patients" | "worklist";
const views: readonly string[] = ["overview", "schedule", "patients", "worklist"];
const subscribe = (callback: () => void) => {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
};
const snapshot = (): WorkspaceView => {
  const hash = window.location.hash.slice(1);
  return views.includes(hash) ? hash as WorkspaceView : "overview";
};
const serverSnapshot = (): WorkspaceView => "overview";
export function useWorkspaceView() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
export function navigateWorkspaceView(view: WorkspaceView) {
  window.location.hash = view;
}
