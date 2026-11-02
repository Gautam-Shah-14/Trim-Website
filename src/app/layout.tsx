import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { SITE, SITE_URL, absoluteUrl } from "@/lib/site";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap", weight: ["500", "600", "700", "800"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `Trim: ${SITE.tagline}`, template: "%s | Trim" },
  description: SITE.description,
  applicationName: "Trim",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website", siteName: "Trim", locale: "en_IN", url: SITE_URL,
    title: `Trim: ${SITE.tagline}`, description: SITE.description,
  },
  twitter: { card: "summary_large_image", title: `Trim: ${SITE.tagline}`, description: SITE.description },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFF8E6" },
    { media: "(prefers-color-scheme: dark)", color: "#14110A" },
  ],
  colorScheme: "light dark",
};

// Applies a saved theme before first paint to avoid a flash.
const themeScript = `try{var t=localStorage.getItem("trim-theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${jakarta.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "Trim by TokenBurners",
              url: SITE_URL,
              logo: absoluteUrl("/brand/icon-512.png"),
              email: SITE.email,
              parentOrganization: { "@type": "Organization", name: SITE.parentName, url: SITE.parentUrl },
            },
            {
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "Trim",
              applicationCategory: "BusinessApplication",
              operatingSystem: "Android, Windows",
              description: SITE.description,
              url: SITE_URL,
              offers: [
                { "@type": "Offer", name: "Starter", price: "599", priceCurrency: "INR", description: "Monthly subscription" },
                { "@type": "Offer", name: "Pro", price: "1299", priceCurrency: "INR", description: "Monthly subscription" },
              ],
            },
          ]}
        />
      </body>
    </html>
  );
}
