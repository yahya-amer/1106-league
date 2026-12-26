import type { Metadata, Viewport } from "next";
import "@fontsource-variable/unbounded";
import "@fontsource-variable/alexandria";
import "./tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "1106 League",
  description: "A private family score prediction game",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "1106 League", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content", themeColor: "#241038" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
