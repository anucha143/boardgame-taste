"use client";

import type { ReactNode } from "react";

import { DemoProvider, type DataMode } from "@/modules/demo/store";

export function Providers({
  children,
  dataMode,
}: {
  children: ReactNode;
  dataMode: DataMode;
}) {
  return <DemoProvider dataMode={dataMode}>{children}</DemoProvider>;
}
