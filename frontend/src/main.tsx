import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { RouterProvider } from "react-router";
import "./index.css";
import ThemeProvider from "./contexts/ThemeProvider";
import { queryClient } from "./services/queryClient";
import { router } from "./router";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        {/* O roteador escolhe a página pelo endereço; tema e cache valem para todas */}
        <RouterProvider router={router} />
      </ThemeProvider>
      {/* Painel para ver o cache; só aparece em desenvolvimento */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </React.StrictMode>,
);
