"use client";

import { Toaster as SonnerToaster, toast } from "sonner";

export { toast };

export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      richColors
      closeButton
      toastOptions={{
        style: {
          borderRadius: "var(--radius-lg)",
          border: "1px solid var(--border)",
          fontFamily: "var(--font-sans)",
        },
      }}
    />
  );
}
