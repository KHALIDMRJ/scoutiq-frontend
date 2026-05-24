"use client";

import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === "light" ? "light" : "dark"}
      richColors
      position="bottom-center"
      toastOptions={{
        duration: 4000,
        style: {
          background: "#0d1a11",
          color: "#e8f5ec",
          border: "1px solid #1a3024",
        },
      }}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      {children}
      <ThemedToaster />
    </ThemeProvider>
  );
}
