import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { startSuite } from "./suite/suite";
import { wakeServer } from "./suite/wake";
import "./suite/suite.css";
import "./index.css";
import "./app.css";
import App from "./App.jsx";
import axiosInstance from "./lib/axios";
import { ClerkProvider } from "@clerk/clerk-react";
import { BrowserRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AxiosProvider from "./components/AxiosProvider.jsx";

// Import your Publishable Key
const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  throw new Error("Missing Clerk Publishable Key");
}

startSuite("codevanta");
wakeServer(axiosInstance, `${(import.meta.env.VITE_API_URL || "").replace(/\/api\/?$/, "")}/health`);

const queryClient = new QueryClient();

// Clerk's sign-in box and account menu in the shared look
const appearance = {
  variables: {
    colorPrimary: "var(--s-accent)",
    colorTextOnPrimaryBackground: "var(--s-on-accent)",
    colorBackground: "var(--s-surface)",
    colorText: "var(--s-text)",
    colorTextSecondary: "var(--s-muted)",
    colorInputBackground: "var(--s-bg)",
    colorInputText: "var(--s-text)",
    borderRadius: "14px",
    fontFamily: "Figtree, sans-serif",
  },
};

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <ClerkProvider publishableKey={PUBLISHABLE_KEY} appearance={appearance}>
          <AxiosProvider>
            <App />
          </AxiosProvider>
        </ClerkProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>
);