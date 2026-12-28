import React from "react";
import { createRoot } from "react-dom/client";
import { StoreProvider } from "@/components/StoreProvider";
import { AdminApp } from "@/components/AdminApp";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <StoreProvider>
        <AdminApp mode="standalone" />
      </StoreProvider>
    </React.StrictMode>
  );
}
