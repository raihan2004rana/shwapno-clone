import React from "react";
import { createRoot } from "react-dom/client";
import { StoreProvider } from "@/components/StoreProvider";
import { StorefrontApp } from "@/components/StorefrontApp";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <StoreProvider>
        <StorefrontApp initialTab="home" mode="standalone" />
      </StoreProvider>
    </React.StrictMode>
  );
}
