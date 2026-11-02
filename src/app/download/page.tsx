import type { Metadata } from "next";
import { DownloadCards } from "@/components/DownloadCards";
import { PageHero } from "@/components/PageHero";

export const metadata: Metadata = {
  title: "Download",
  description: "Download the Trim customer app, the salon app and the Windows desktop app.",
  alternates: { canonical: "/download" },
};

export default function DownloadPage() {
  return (
    <>
      <PageHero eyebrow="Download" title="Get the Trim apps">
        Android apps are installed from a file for now. Download only from this page, and check the checksum if you like.
      </PageHero>
      <section className="section">
        <div className="container">
          <DownloadCards />
          <div className="callout info" style={{ marginTop: 32 }}>
            <div>
              <strong>Installing an Android app from a file.</strong> Android may ask you to allow installs from your browser or file manager. Allow it only for the file you just downloaded from this page. The desktop app needs a Pro plan to sign in.
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
