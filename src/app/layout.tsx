import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";

export const metadata: Metadata = {
  title: "Shwapno — Bangladesh's Trusted Supermarket & Online Grocery",
  description:
    "Shop farm-fresh groceries, halal meats, Padma fish, rice, cooking oil, dairy, snacks & household essentials with 60-minute express delivery.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.__FIREBASE_CONFIG__ = {
                enabled: true,
                mode: "firestore", // "firestore" | "rtdb"
                apiKey: "DEMO_API_KEY",
                authDomain: "demo-shwapno.firebaseapp.com",
                databaseURL: "https://demo-shwapno-default-rtdb.asia-southeast1.firebasedatabase.app",
                projectId: "demo-shwapno",
                storageBucket: "demo-shwapno.appspot.com",
                messagingSenderId: "000000000000",
                appId: "1:000000000000:web:demo000000000000",
                collectionPrefix: "shwapno_v1"
              };
            `,
          }}
        />
      </head>
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
