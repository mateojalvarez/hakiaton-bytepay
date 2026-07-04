"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

type MaskingContextValue = {
  maskNames: boolean;
  setMaskNames: (value: boolean) => void;
};

const MaskingContext = createContext<MaskingContextValue | null>(null);

export function MaskingProvider({ children }: { children: ReactNode }) {
  const [maskNames, setMaskNames] = useState(true);
  const value = useMemo(() => ({ maskNames, setMaskNames }), [maskNames]);

  return <MaskingContext.Provider value={value}>{children}</MaskingContext.Provider>;
}

export function useMasking(): MaskingContextValue {
  const context = useContext(MaskingContext);
  if (!context) {
    throw new Error("useMasking must be used within MaskingProvider");
  }
  return context;
}
