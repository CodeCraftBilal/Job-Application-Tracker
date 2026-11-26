import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Free Job Application Tracker | Organize and Track Your Job Search",
    template: "%s | JobTrack",
  },
  description:
    "Track job applications, organize opportunities into folders, manage interview progress, and stay on top of your job search with a simple job application tracker.",
  applicationName: "JobTrack",
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    type: "website",
    siteName: "JobTrack",
    title: "Free Job Application Tracker | Organize and Track Your Job Search",
    description:
      "Track job applications, organize opportunities into folders, manage interview progress, and stay on top of your job search with a simple job application tracker.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Job Application Tracker | Organize and Track Your Job Search",
    description:
      "Track job applications, organize opportunities into folders, manage interview progress, and stay on top of your job search with a simple job application tracker.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
