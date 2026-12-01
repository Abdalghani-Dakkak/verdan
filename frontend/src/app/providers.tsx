"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { Toaster } from "sonner";
import { CartProvider } from "@/lib/cart";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <CartProvider>{children}</CartProvider>
      <Toaster
        dir="rtl"
        position="top-center"
        theme="dark"
        toastOptions={{
          style: {
            background: "#161616",
            border: "1px solid rgba(198,161,91,0.3)",
            color: "#ece6da",
            fontFamily: "var(--font-plex-arabic)",
          },
        }}
      />
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
    </QueryClientProvider>
  );
}
