"use client";

import type { ReactNode } from "react";

import { DemoProvider, type DataMode } from "@/modules/demo/store";

export function Providers({
  children,
  dataMode,
  requireAuth = false,
}: {
  children: ReactNode;
  dataMode: DataMode;
  requireAuth?: boolean;
}) {
  return (
    <DemoProvider dataMode={dataMode} requireAuth={requireAuth}>
      {children}
    </DemoProvider>
  );
}
