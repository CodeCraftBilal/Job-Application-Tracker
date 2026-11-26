import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CheckCircle2,
  FolderKanban,
  History,
  Link2,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { StatusBadge } from "@/components/applications/status-badge";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: {
    absolute:
      "Free Job Application Tracker | Organize and Track Your Job Search",
  },
  description:
    "Track job applications, organize opportunities into folders, manage interview progress, and stay on top of your job search with a simple job application tracker.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Free Job Application Tracker | Organize and Track Your Job Search",
    description:
      "Track job applications, organize opportunities into folders, manage interview progress, and stay on top of your job search with a simple job application tracker.",
    url: "/",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Job Application Tracker | Organize and Track Your Job Search",
    description:
      "Track job applications, organize opportunities into folders, manage interview progress, and stay on top of your job search with a simple job application tracker.",
  },
};

const FEATURES = [
  {
    icon: SlidersHorizontal,
    title: "Dynamic Custom Fields",
    description:
      "Create your own Short Text, Long Text, Currency, Date, URL, Email, Phone, Checkbox, Single Select, and Multi Select fields without limits.",
  },
  {
    icon: FolderKanban,
    title: "Smart Folder Organization",
    description:
      "Group applications into color-coded folders like Internships, Remote Jobs, or Full-Time roles with live application counts.",
  },
  {
    icon: History,
    title: "12-Stage Status & History",
    description:
      "Move opportunities from Saved to Offer Accepted with color-coded badges and an automatic timestamped status history timeline.",
  },
  {
    icon: BarChart3,
    title: "Real-Time Search Dashboard",
    description:
      "Monitor totals, interview pipelines, upcoming follow-ups, and 14-day application activity charts calculated from your live records.",
  },
  {
    icon: Search,
    title: "Table & Card Views",
    description:
      "Switch between compact table rows and visual cards while searching, filtering by folder or status, and sorting with pagination.",
  },
  {
    icon: Link2,
    title: "Clickable Links & Contacts",
    description:
      "Open validated job posts and company websites in a new tab, email recruiters via mailto, and dial contacts directly.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Sign in securely with Google",
    description:
      "Authenticate in one click using Google OAuth. Your personal workspace and starter folders are automatically prepared.",
  },
  {
    step: "02",
    title: "Customize folders and fields",
    description:
      "Organize opportunities into custom folders and define any extra tracking fields you care about, like Work Arrangement or Equity.",
  },
  {
    step: "03",
    title: "Track every interview and follow-up",
    description:
      "Log applications, update statuses in real time, monitor interview dates, and review your full application timeline.",
  },
];

const BENEFITS = [
  "No messy spreadsheets or broken formulas",
  "Private, isolated storage per Google account",
  "Consistent light and dark themes across devices",
  "Fast search, multi-filter, and sorting across hundreds of applications",
  "Safe folder deletion with automatic application reassignment",
  "Always-up-to-date status timeline for every application",
];

const FAQS = [
  {
    question: "Is JobTrack free to use?",
    answer:
      "Yes. JobTrack is a free personal job application tracker designed to help job seekers organize applications, interviews, folders, and custom fields.",
  },
  {
    question: "How does custom field tracking work?",
    answer:
      "You can build custom fields across 12 data types including Single Select, Multi Select, Currency, URL, Email, Phone Number, Date, and Checkbox. Every field dynamically appears inside your application form and detail views.",
  },
  {
    question: "Is my job search data private?",
    answer:
      "Yes. You sign in with Google OAuth via NextAuth.js v4, and every folder, application, custom field, and status history record is isolated strictly to your authenticated user account.",
  },
  {
    question: "What happens to applications if I delete a folder?",
    answer:
      "Deleting a folder never deletes your job applications. JobTrack lets you safely reassign them to another folder or move them into Uncategorized.",
  },
];

export default function LandingPage() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: "JobTrack",
        applicationCategory: "ProductivityApplication",
        operatingSystem: "Web",
        url: baseUrl,
        description:
          "Track job applications, organize opportunities into folders, manage interview progress, and stay on top of your job search.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-bold tracking-tight"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <BriefcaseBusiness className="size-4" aria-hidden="true" />
            </span>
            <span className="text-lg">JobTrack</span>
          </Link>

          <nav
            aria-label="Landing page navigation"
            className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex"
          >
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-foreground">
              How It Works
            </a>
            <a href="#preview" className="hover:text-foreground">
              Preview
            </a>
            <a href="#faq" className="hover:text-foreground">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Link href="/login">
                <span>Get Started</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. Hero Section */}
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-indigo-50/50 via-background to-background py-20 sm:py-28 dark:from-indigo-950/20">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background px-3.5 py-1 text-xs font-medium text-muted-foreground shadow-xs">
              <Sparkles
                className="size-3.5 text-indigo-600 dark:text-indigo-400"
                aria-hidden="true"
              />
              <span>Personal Job Search Workspace • Free Forever</span>
            </div>

            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Organize and track every job application without spreadsheet chaos
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Track job applications, organize opportunities into custom folders,
              build dynamic custom fields, and manage every interview stage in
              one focused workspace.
            </p>

            <div className="mx-auto mt-9 flex max-w-sm flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <GoogleSignInButton
                label="Sign in with Google"
                callbackUrl="/dashboard"
                className="sm:w-auto sm:px-6"
              />
              <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
                <a href="#preview">Explore Preview</a>
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                Google OAuth 2.0 Security
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-indigo-600 dark:text-indigo-400" />
                12 Custom Field Data Types
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-indigo-600 dark:text-indigo-400" />
                Starter Folders Included
              </span>
            </div>
          </div>
        </section>

        {/* 2. Main Features */}
        <section id="features" className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Everything you need to run a structured job search
              </h2>
              <p className="mt-3 text-muted-foreground">
                Built for clarity from your first saved role to your signed
                offer.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.title} className="border-border/80">
                    <CardHeader className="space-y-3">
                      <div className="flex size-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                        <Icon className="size-5" aria-hidden="true" />
                      </div>
                      <CardTitle className="text-lg">{feature.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. How It Works */}
        <section id="how-it-works" className="border-y bg-muted/30 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                How JobTrack works
              </h2>
              <p className="mt-3 text-muted-foreground">
                Go from scattered browser tabs to a clear pipeline in under a
                minute.
              </p>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border bg-card p-6 shadow-xs"
                >
                  <span className="inline-block rounded-md bg-indigo-600 px-2.5 py-1 font-mono text-xs font-semibold text-white">
                    Step {item.step}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Dashboard Preview */}
        <section id="preview" className="py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                A calm, high-signal workspace
              </h2>
              <p className="mt-3 text-muted-foreground">
                Color-coded statuses, live metrics, and custom fields designed
                for rapid daily updates.
              </p>
            </div>

            <div className="mt-12 rounded-2xl border bg-card p-4 shadow-xl sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b pb-4">
                <div className="flex items-center gap-2">
                  <span className="size-3 rounded-full bg-red-400" />
                  <span className="size-3 rounded-full bg-amber-400" />
                  <span className="size-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-medium text-muted-foreground">
                    JobTrack Workspace Preview
                  </span>
                </div>
                <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  Light & Dark Mode
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-lg border p-3.5">
                  <p className="text-xs text-muted-foreground">
                    Total Applications
                  </p>
                  <p className="mt-1 text-2xl font-bold">24</p>
                </div>
                <div className="rounded-lg border p-3.5">
                  <p className="text-xs text-muted-foreground">Applied</p>
                  <p className="mt-1 text-2xl font-bold">11</p>
                </div>
                <div className="rounded-lg border p-3.5">
                  <p className="text-xs text-muted-foreground">Interviewing</p>
                  <p className="mt-1 text-2xl font-bold">5</p>
                </div>
                <div className="rounded-lg border p-3.5">
                  <p className="text-xs text-muted-foreground">Offers</p>
                  <p className="mt-1 text-2xl font-bold">2</p>
                </div>
              </div>

              <div className="mt-5 overflow-hidden rounded-xl border">
                <div className="grid grid-cols-4 border-b bg-muted/40 px-4 py-2.5 text-xs font-medium text-muted-foreground">
                  <span>Role</span>
                  <span>Company</span>
                  <span>Folder</span>
                  <span>Status</span>
                </div>
                <div className="divide-y text-sm">
                  <div className="grid grid-cols-4 items-center px-4 py-3">
                    <span className="font-medium">Senior Frontend Engineer</span>
                    <span className="text-muted-foreground">Linear</span>
                    <span className="text-muted-foreground">Remote Jobs</span>
                    <StatusBadge status="INTERVIEWING" />
                  </div>
                  <div className="grid grid-cols-4 items-center px-4 py-3">
                    <span className="font-medium">Full-Stack Developer</span>
                    <span className="text-muted-foreground">Vercel</span>
                    <span className="text-muted-foreground">Full-Time Jobs</span>
                    <StatusBadge status="ASSESSMENT" />
                  </div>
                  <div className="grid grid-cols-4 items-center px-4 py-3">
                    <span className="font-medium">Product Engineer</span>
                    <span className="text-muted-foreground">Notion</span>
                    <span className="text-muted-foreground">Full-Time Jobs</span>
                    <StatusBadge status="OFFER_ACCEPTED" />
                  </div>
                  <div className="grid grid-cols-4 items-center px-4 py-3">
                    <span className="font-medium">Software Engineering Intern</span>
                    <span className="text-muted-foreground">Stripe</span>
                    <span className="text-muted-foreground">Internships</span>
                    <StatusBadge status="APPLIED" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Benefits */}
        <section className="border-y bg-muted/30 py-20 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Built to replace fragile spreadsheets
              </h2>
              <p className="mt-4 text-muted-foreground">
                Spreadsheets slow down as soon as you track custom interview
                stages, recruiter links, or multiple role categories. JobTrack
                gives every opportunity a clean, structured home.
              </p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {BENEFITS.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2.5 rounded-xl border bg-card p-4 text-sm font-medium shadow-xs"
                >
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 6. FAQ */}
        <section id="faq" className="py-20 sm:py-24">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Frequently asked questions
              </h2>
              <p className="mt-3 text-muted-foreground">
                Quick answers about security, custom fields, and organization.
              </p>
            </div>

            <div className="mt-12 grid gap-4">
              {FAQS.map((faq) => (
                <Card key={faq.question}>
                  <CardHeader>
                    <CardTitle className="text-base">{faq.question}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {faq.answer}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Final CTA */}
        <section className="border-t bg-indigo-600 py-16 text-white">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Take control of your job search today
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-indigo-100">
              Sign in with Google to unlock your personalized dashboard, starter
              folders, and custom-field job tracker.
            </p>
            <div className="mx-auto mt-8 flex max-w-xs justify-center">
              <GoogleSignInButton
                label="Get Started with Google"
                callbackUrl="/dashboard"
                className="border-white bg-white text-zinc-900 hover:bg-zinc-100 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
              />
            </div>
          </div>
        </section>
      </main>

      {/* 8. Footer */}
      <footer className="border-t bg-card py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-muted-foreground sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <BriefcaseBusiness
              className="size-4 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            <span>JobTrack</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-foreground">
              How It Works
            </a>
            <a href="#faq" className="hover:text-foreground">
              FAQ
            </a>
            <Link href="/login" className="hover:text-foreground">
              Sign In
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
          </div>

          <p className="text-xs">
            Built with Next.js, Prisma, NextAuth &amp; PostgreSQL.
          </p>
        </div>
      </footer>
    </div>
  );
}
