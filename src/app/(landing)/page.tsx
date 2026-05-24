"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion, useInView, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Brain,
  Check,
  Flame,
  Menu,
  Mic,
  PlayCircle,
  Target,
  X,
  Zap,
} from "lucide-react";
import { PitchPattern } from "./_components/pitch-pattern";

// Heavy Three.js component — loaded lazily, not SSR'd, desktop-only
const FloatingBall = dynamic(
  () => import("./_components/floating-ball").then((m) => ({ default: m.FloatingBall })),
  { ssr: false, loading: () => null }
);

function useIsDesktop(query = "(min-width: 768px)") {
  const [matches, setMatches] = React.useState(false);
  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

const EASE = [0.22, 1, 0.36, 1] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: EASE, delay: i * 0.06 },
  }),
};

const features = [
  {
    icon: Target,
    title: "xG Model",
    body: "Every shot's probability, visualized.",
  },
  {
    icon: Flame,
    title: "xT Mapping",
    body: "See which zones create danger.",
  },
  {
    icon: BarChart3,
    title: "VAEP Engine",
    body: "Value every action, not just goals.",
  },
  {
    icon: Brain,
    title: "AI Scouting",
    body: "Claude writes the report, you make the call.",
  },
  {
    icon: Zap,
    title: "Live Analysis",
    body: "Real-time WebSocket match intelligence.",
  },
  {
    icon: Mic,
    title: "AI Chat",
    body: "Ask anything about your match in French or English.",
  },
];

const steps = [
  {
    n: "01",
    title: "Upload CSV",
    body: "Drop a StatsBomb-style event file. We validate, parse, and stage it.",
  },
  {
    n: "02",
    title: "AI Processes",
    body: "xG · xT · VAEP run in seconds. Claude drafts the tactical narrative.",
  },
  {
    n: "03",
    title: "Full Intelligence",
    body: "Heatmaps, passing networks, scouting reports — ready to share.",
  },
];

const tiers = [
  {
    name: "Free",
    price: "€0",
    cadence: "forever",
    features: ["3 matches / month", "xG + xT models", "Basic visualizations", "PDF export"],
    cta: "Start free",
    featured: false,
  },
  {
    name: "Pro",
    price: "€29",
    cadence: "/month",
    features: [
      "Unlimited matches",
      "Full xG · xT · VAEP suite",
      "AI scouting reports",
      "Bilingual AI chat",
      "Priority processing",
    ],
    cta: "Go Pro",
    featured: true,
  },
  {
    name: "Club",
    price: "€99",
    cadence: "/month",
    features: [
      "Everything in Pro",
      "REST API access",
      "Custom model training",
      "White-label exports",
      "Dedicated support",
    ],
    cta: "Talk to sales",
    featured: false,
  },
];

export default function LandingPage() {
  const heroRef = React.useRef<HTMLElement>(null);
  const featuresRef = React.useRef<HTMLElement>(null);
  const workflowRef = React.useRef<HTMLElement>(null);
  const pricingRef = React.useRef<HTMLElement>(null);
  const ctaRef = React.useRef<HTMLElement>(null);
  const footerRef = React.useRef<HTMLElement>(null);

  const heroInView = useInView(heroRef, { amount: 0.2 });
  const featuresInView = useInView(featuresRef, { amount: 0.2 });
  const workflowInView = useInView(workflowRef, { amount: 0.2 });
  const pricingInView = useInView(pricingRef, { amount: 0.2 });
  const ctaInView = useInView(ctaRef, { amount: 0.2 });
  const footerInView = useInView(footerRef, { amount: 0.2 });

  const ballPosition = React.useMemo(() => {
    if (ctaInView) return { x: "65vw", y: "75vh" };
    if (pricingInView) return { x: "10vw", y: "60vh" };
    if (workflowInView) return { x: "65vw", y: "45vh" };
    if (featuresInView) return { x: "10vw", y: "30vh" };
    if (heroInView) return { x: "72vw", y: "15vh" };
    return { x: "72vw", y: "15vh" };
  }, [heroInView, featuresInView, workflowInView, pricingInView, ctaInView]);

  const isDesktop = useIsDesktop();

  return (
    <>
      {isDesktop && <FloatingBall position={ballPosition} hidden={footerInView} />}
      <main className="relative bg-surface text-text overflow-x-hidden">
        <SiteHeader />
        <HeroSection sectionRef={heroRef} />
        <FeaturesSection sectionRef={featuresRef} />
        <HowItWorksSection sectionRef={workflowRef} />
        <PricingSection sectionRef={pricingRef} />
        <CTABanner sectionRef={ctaRef} />
        <SiteFooter footerRef={footerRef} />
      </main>
    </>
  );
}

function SiteHeader() {
  const [menuOpen, setMenuOpen] = React.useState(false);

  React.useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const navLinks = [
    { href: "#features", label: "Features" },
    { href: "#how", label: "How it works" },
    { href: "#pricing", label: "Pricing" },
    { href: "#", label: "Docs" },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border/40 bg-surface/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <LogoMark className="h-7 w-7 text-gold" />
          <span className="font-display text-lg font-bold tracking-tight">
            ScoutIQ
          </span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-text-sub md:flex">
          {navLinks.map((l) => (
            <a key={l.label} href={l.href} className="hover:text-text">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/login"
            prefetch
            className="hidden sm:inline-flex h-11 items-center px-2 text-sm text-text-sub hover:text-text"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            prefetch
            className="inline-flex h-11 min-w-[44px] items-center rounded-full bg-gold px-4 text-sm font-semibold text-surface transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            Get started
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="md:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg text-text hover:bg-surface-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
          >
            <Menu className="h-6 w-6" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Mobile full-screen menu overlay */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="md:hidden fixed inset-0 z-50 bg-[#0a3d1f] flex flex-col"
        >
          <div className="flex items-center justify-between px-4 h-16 border-b border-white/10">
            <Link href="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2">
              <LogoMark className="h-7 w-7 text-gold" />
              <span className="font-display text-lg font-bold tracking-tight text-white">
                ScoutIQ
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
            >
              <X className="h-6 w-6" strokeWidth={2} />
            </button>
          </div>
          <nav
            aria-label="Mobile primary"
            className="flex-1 flex flex-col items-stretch justify-center gap-2 px-6 pb-12"
          >
            {navLinks.map((l) => (
              <a
                key={l.label}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="block py-4 font-display text-3xl font-semibold text-white hover:text-gold transition-colors border-b border-white/10"
              >
                {l.label}
              </a>
            ))}
            <div className="mt-8 flex flex-col gap-3">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-12 w-full items-center justify-center rounded-full border border-white/30 px-6 text-base font-semibold text-white hover:bg-white/10 transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-12 w-full items-center justify-center rounded-full bg-gold px-6 text-base font-semibold text-surface"
              >
                Get started
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

function HeroSection({ sectionRef }: { sectionRef: React.RefObject<HTMLElement> }) {
  const [demoOpen, setDemoOpen] = React.useState(false);

  React.useEffect(() => {
    if (!demoOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDemoOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [demoOpen]);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative isolate min-h-dvh overflow-hidden pt-16"
    >
      <PitchPattern
        className="pointer-events-none absolute inset-0 h-full w-full"
        opacity={0.18}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(15,92,46,0.35),transparent_60%),radial-gradient(ellipse_at_bottom,rgba(7,13,10,1),transparent_70%)]"
      />

      {/* Ball lives at 65vw — content stays in LEFT 55% (max-width 52vw on md+) */}
      <div className="relative flex min-h-dvh w-full items-center px-4 sm:px-6 md:px-[80px] py-12 md:py-0">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
          className="relative z-10 w-full md:max-w-[52vw]"
        >
          <motion.p
            variants={fadeUp}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/5 px-3 py-1 text-[10px] sm:text-xs uppercase tracking-[0.2em] sm:tracking-[0.25em] text-gold"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
            Football Intelligence · AI Native
          </motion.p>

          <motion.h1
            variants={fadeUp}
            className="font-display font-extrabold leading-[0.95] tracking-tight text-balance md:max-w-[62vw]"
            style={{ fontSize: "clamp(2.5rem, 8vw, 5rem)" }}
          >
            <span className="block">THE INTELLIGENCE</span>
            <span className="block">
              BEHIND EVERY <span className="text-gold">GOAL</span>.
            </span>
          </motion.h1>

          {/* Mobile-only inline football mark (replaces 3D ball) */}
          <motion.div
            variants={fadeUp}
            aria-hidden="true"
            className="md:hidden mt-6 flex items-center gap-3 text-text-sub"
          >
            <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-white to-text-sub/60 shadow-[inset_0_-6px_12px_rgba(0,0,0,0.25),0_8px_20px_-8px_rgba(0,0,0,0.6)] ring-1 ring-black/20">
              <svg viewBox="0 0 32 32" className="h-8 w-8 text-surface" fill="none" stroke="currentColor" strokeWidth="1.5">
                <polygon points="16,8 21,11 19,17 13,17 11,11" fill="currentColor" />
                <path d="M21 11l5 1M11 11l-5 1M13 17l-2 6M19 17l2 6" />
              </svg>
            </span>
            <span className="h-px flex-1 bg-gradient-to-r from-gold/40 to-transparent" />
          </motion.div>

          <motion.p
            variants={fadeUp}
            className="mt-6 md:mt-7 max-w-xl leading-relaxed text-text-sub"
            style={{ fontSize: "clamp(1rem, 2vw, 1.25rem)" }}
          >
            Upload your match data. Get xG, xT, VAEP, tactical analysis, and AI
            scouting reports — in seconds.
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mt-8 md:mt-10 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4"
          >
            <Link
              href="/register"
              prefetch
              className="group relative z-20 inline-flex h-12 min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-surface shadow-[0_10px_40px_-12px_rgba(240,180,41,0.6)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              Start Free Analysis
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              onClick={() => setDemoOpen(true)}
              className="relative z-20 inline-flex h-12 min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-text-sub/40 px-6 text-sm font-semibold text-text transition-colors hover:border-gold hover:text-gold"
            >
              <PlayCircle className="h-5 w-5" />
              Watch Demo
            </button>
          </motion.div>

          <motion.dl
            variants={fadeUp}
            className="mt-10 md:mt-14 grid max-w-lg grid-cols-3 gap-3 sm:gap-6 text-left"
          >
            {[
              ["3.2s", "Avg processing"],
              ["94%", "xG accuracy"],
              ["12+", "Tactical metrics"],
            ].map(([k, v]) => (
              <div key={v} className="border-l border-border pl-3 sm:pl-4">
                <dt className="font-display text-xl sm:text-2xl font-bold text-gold tabular-nums">
                  {k}
                </dt>
                <dd className="mt-1 text-[10px] sm:text-xs uppercase tracking-wider text-text-sub">
                  {v}
                </dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center">
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="flex h-9 w-5 items-start justify-center rounded-full border border-text-sub/40 p-1"
        >
          <span className="h-1.5 w-1 rounded-full bg-text-sub" />
        </motion.div>
      </div>

      {demoOpen && <DemoModal onClose={() => setDemoOpen(false)} />}
    </section>
  );
}

function DemoModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ScoutIQ product demo"
      onClick={onClose}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl rounded-2xl border border-border bg-surface-2 p-6 sm:p-8 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close demo"
          className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-lg text-text-sub hover:bg-surface-3 hover:text-text transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <h3 className="font-display text-2xl font-bold text-text text-center">
          ScoutIQ Demo
        </h3>
        <p className="mt-2 text-sm text-text-sub text-center">
          A full walkthrough is coming soon.
        </p>

        <div className="mt-6 aspect-video rounded-xl border border-border bg-surface-3 grid place-items-center text-center px-6">
          <div>
            <span aria-hidden="true" className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-gold/15 text-gold ring-1 ring-gold/25">
              <PlayCircle className="h-7 w-7" />
            </span>
            <p className="text-sm font-medium text-text">Upload a match to see the full analysis</p>
            <p className="mt-1 text-xs text-text-sub">xG, xT, VAEP, tactical report — in seconds.</p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 items-center justify-center rounded-full border border-border bg-surface-3 px-5 text-sm font-medium text-text hover:border-text-sub/40 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
          >
            Close
          </button>
          <Link
            href="/register"
            prefetch
            onClick={onClose}
            className="group inline-flex h-11 items-center justify-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-surface shadow-[0_10px_40px_-12px_rgba(240,180,41,0.6)] hover:scale-[1.02] active:scale-[0.98] transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/40"
          >
            Try It Free
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function FeaturesSection({ sectionRef }: { sectionRef: React.RefObject<HTMLElement> }) {
  return (
    <section
      ref={sectionRef}
      id="features"
      className="relative border-t border-border/40"
      style={{ paddingTop: "clamp(40px, 8vw, 120px)", paddingBottom: "clamp(40px, 8vw, 120px)" }}
    >
      {/* Ball lives at 10vw (LEFT) — content wrapper pushed right with pl-[42vw] */}
      <div className="w-full px-4 sm:px-6 md:pl-[42vw] md:pr-[80px]">
        <div className="min-w-0">
          <SectionHeading
            eyebrow="Capabilities"
            title={
              <>
                Every layer of the game,
                <br />
                <span className="text-gold">decoded.</span>
              </>
            }
            subtitle="Six engines working in concert — from probability models to live tactical commentary."
          />

          <ul className="mt-10 sm:mt-16 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <motion.li
                  key={f.title}
                  custom={i}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-80px" }}
                  variants={fadeUp}
                  className="group relative overflow-hidden rounded-2xl border border-border/60 bg-surface-2/60 p-7 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-[0_25px_50px_-12px_rgba(240,180,41,0.18)]"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gold/0 blur-2xl transition-colors duration-500 group-hover:bg-gold/20"
                  />
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold/25 bg-gold/10 text-gold">
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold tracking-tight">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-sub">
                    {f.body}
                  </p>
                </motion.li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection({ sectionRef }: { sectionRef: React.RefObject<HTMLElement> }) {
  const innerRef = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: innerRef,
    offset: ["start 80%", "end 30%"],
  });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section
      ref={sectionRef}
      id="how"
      className="relative border-t border-border/40"
      style={{ paddingTop: "clamp(40px, 8vw, 120px)", paddingBottom: "clamp(40px, 8vw, 120px)" }}
    >
      {/* Ball lives at 65vw (RIGHT) — content stays LEFT (max-width 58vw on md+) */}
      <div className="w-full px-4 sm:px-6 md:px-[80px]">
        <div ref={innerRef} className="min-w-0 md:max-w-[58vw]">
          <SectionHeading
            eyebrow="Workflow"
            title={
              <>
                From CSV to clarity,
                <br />
                <span className="text-gold">in three steps.</span>
              </>
            }
            subtitle="No spreadsheets. No notation systems. Just upload and read."
          />

          <div className="relative mt-12 sm:mt-20">
            {/* Desktop horizontal connecting line */}
            <div
              aria-hidden="true"
              className="absolute left-0 right-0 top-12 hidden h-px bg-border md:block"
            />
            <motion.div
              aria-hidden="true"
              style={{ scaleX: lineScale, transformOrigin: "left" }}
              className="absolute left-0 right-0 top-12 hidden h-px origin-left bg-gradient-to-r from-gold via-gold/70 to-gold/20 md:block"
            />

            {/* Mobile vertical connecting line (anchored to circle centers) */}
            <div
              aria-hidden="true"
              className="md:hidden absolute left-12 top-12 bottom-12 w-px bg-border"
            />
            <motion.div
              aria-hidden="true"
              style={{ scaleY: lineScale, transformOrigin: "top" }}
              className="md:hidden absolute left-12 top-12 bottom-12 w-px origin-top bg-gradient-to-b from-gold via-gold/70 to-gold/20"
            />

            <ol className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-10">
              {steps.map((s, i) => (
                <motion.li
                  key={s.n}
                  custom={i}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-80px" }}
                  variants={fadeUp}
                  className="relative"
                >
                  <div className="relative z-10 flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full border border-gold/30 bg-surface text-gold">
                    <span className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
                      {s.n}
                    </span>
                  </div>
                  <h3 className="mt-5 sm:mt-7 font-display font-semibold tracking-tight" style={{ fontSize: "clamp(1.2rem, 2vw, 1.8rem)" }}>
                    {s.title}
                  </h3>
                  <p className="mt-3 max-w-sm text-sm leading-relaxed text-text-sub">
                    {s.body}
                  </p>
                </motion.li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function PricingSection({ sectionRef }: { sectionRef: React.RefObject<HTMLElement> }) {
  return (
    <section
      ref={sectionRef}
      id="pricing"
      className="relative border-t border-border/40"
      style={{ paddingTop: "clamp(40px, 8vw, 120px)", paddingBottom: "clamp(40px, 8vw, 120px)" }}
    >
      {/* Ball lives at 10vw (LEFT) — content wrapper pushed right with pl-[38vw] */}
      <div className="w-full px-4 sm:px-6 md:pl-[38vw] md:pr-[80px]">
        <div className="min-w-0 md:ml-auto md:max-w-[860px]">
          <SectionHeading
            eyebrow="Pricing"
            title={
              <>
                Built for analysts,
                <br />
                <span className="text-gold">priced for clubs.</span>
              </>
            }
            subtitle="Start free. Upgrade when your match-day routine demands it."
          />

          <div className="mt-10 sm:mt-16 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {tiers.map((tier, i) => (
              <motion.div
                key={tier.name}
                custom={i}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-80px" }}
                variants={fadeUp}
                className={[
                  "relative flex flex-col rounded-2xl border p-6 sm:p-8 backdrop-blur-sm",
                  tier.featured
                    ? "border-gold/60 bg-surface-2 shadow-[0_30px_80px_-20px_rgba(240,180,41,0.25)] lg:-translate-y-3 lg:scale-[1.02]"
                    : "border-border/60 bg-surface-2/60",
                ].join(" ")}
              >
                {tier.featured && (
                  <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-surface">
                    <span className="h-1.5 w-1.5 rounded-full bg-surface" />
                    Most Popular
                  </span>
                )}

                <h3 className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-text-sub">
                  {tier.name}
                </h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="font-display text-5xl font-bold tabular-nums">
                    {tier.price}
                  </span>
                  <span className="text-sm text-text-sub">{tier.cadence}</span>
                </div>

                <ul className="mt-8 flex-1 space-y-3 text-sm">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check
                        className={[
                          "mt-0.5 h-4 w-4 shrink-0",
                          tier.featured ? "text-gold" : "text-text-sub",
                        ].join(" ")}
                        strokeWidth={2.5}
                      />
                      <span className="leading-relaxed">{feat}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/dashboard"
                  className={[
                    "mt-8 sm:mt-10 inline-flex h-12 min-h-[44px] w-full items-center justify-center rounded-full px-5 text-sm font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98]",
                    tier.featured
                      ? "bg-gold text-surface shadow-[0_10px_30px_-10px_rgba(240,180,41,0.5)]"
                      : "border border-text-sub/40 text-text hover:border-gold hover:text-gold",
                  ].join(" ")}
                >
                  {tier.cta}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function CTABanner({ sectionRef }: { sectionRef: React.RefObject<HTMLElement> }) {
  return (
    <section ref={sectionRef} className="relative border-t border-border/40">
      <div className="relative isolate overflow-hidden">
        <PitchPattern
          className="pointer-events-none absolute inset-0 h-full w-full"
          opacity={0.12}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(135deg,#0a3d1f_0%,#0d1a11_55%,#070d0a_100%)]"
        />
        {/* Ball lives at 65vw (RIGHT) — content stays LEFT (max-width 55% on md+) */}
        <div
          className="relative w-full px-4 sm:px-6 md:px-[80px]"
          style={{ paddingTop: "clamp(40px, 8vw, 120px)", paddingBottom: "clamp(40px, 8vw, 120px)" }}
        >
          <div className="min-w-0 md:max-w-[55%]">
            <motion.h2
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, ease: EASE }}
              className="font-display font-bold tracking-tight text-balance"
              style={{ fontSize: "clamp(2rem, 5vw, 4rem)" }}
            >
              Ready to see your game
              <br className="hidden sm:block" /> <span className="text-gold">differently?</span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
              className="mt-5 max-w-xl text-text-sub"
              style={{ fontSize: "clamp(0.95rem, 1.6vw, 1.125rem)" }}
            >
              Drop your first match file. Get probabilities, threat zones, and a
              scouting report before half-time would have ended.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.16, ease: EASE }}
              className="mt-8 sm:mt-10"
            >
              <Link
                href="/upload"
                className="group inline-flex h-14 w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gold px-6 sm:px-8 text-sm sm:text-base font-semibold text-surface shadow-[0_20px_50px_-15px_rgba(240,180,41,0.6)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <span className="text-center">Upload Your First Match — It&apos;s Free</span>
                <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SiteFooter({ footerRef }: { footerRef: React.RefObject<HTMLElement> }) {
  return (
    <footer ref={footerRef} className="border-t border-border/60 bg-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="flex items-center gap-2">
              <LogoMark className="h-7 w-7 text-gold" />
              <span className="font-display text-lg font-bold tracking-tight">
                ScoutIQ
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-text-sub">
              Football intelligence that turns match data into tactical clarity
              — in seconds, not in spreadsheets.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <SocialLink href="#" label="Twitter">
                <TwitterIcon className="h-4 w-4" />
              </SocialLink>
              <SocialLink href="#" label="LinkedIn">
                <LinkedInIcon className="h-4 w-4" />
              </SocialLink>
              <SocialLink href="#" label="GitHub">
                <GitHubIcon className="h-4 w-4" />
              </SocialLink>
            </div>
          </div>

          <div className="md:col-span-7">
            <div className="grid grid-cols-2 gap-6 sm:gap-8 sm:grid-cols-3">
              <FooterCol
                title="Product"
                items={[
                  { label: "Features", href: "#features" },
                  { label: "Pricing", href: "#pricing" },
                  { label: "Changelog", href: "#" },
                ]}
              />
              <FooterCol
                title="Resources"
                items={[
                  { label: "Docs", href: "#" },
                  { label: "GitHub", href: "#" },
                  { label: "API", href: "#" },
                ]}
              />
              <FooterCol
                title="Company"
                items={[
                  { label: "About", href: "#" },
                  { label: "Contact", href: "#" },
                  { label: "Privacy", href: "#" },
                ]}
              />
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-start justify-between gap-3 border-t border-border/60 pt-8 text-xs text-text-sub sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} ScoutIQ. All rights reserved.</p>
          <p className="font-mono">
            Built with FastAPI + XGBoost + Claude AI
          </p>
        </div>
      </div>
    </footer>
  );
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: React.ReactNode;
  subtitle: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, ease: EASE }}
      className="max-w-2xl"
    >
      <p className="inline-flex items-center gap-2 text-[10px] sm:text-xs uppercase tracking-[0.25em] sm:tracking-[0.3em] text-gold">
        <span className="h-px w-6 bg-gold" />
        {eyebrow}
      </p>
      <h2
        className="mt-4 sm:mt-5 font-display font-bold leading-[1.05] tracking-tight text-balance"
        style={{ fontSize: "clamp(1.75rem, 5vw, 3.5rem)" }}
      >
        {title}
      </h2>
      <p
        className="mt-4 sm:mt-5 leading-relaxed text-text-sub"
        style={{ fontSize: "clamp(0.95rem, 1.6vw, 1.125rem)" }}
      >
        {subtitle}
      </p>
    </motion.div>
  );
}

function FooterCol({
  title,
  items,
}: {
  title: string;
  items: { label: string; href: string }[];
}) {
  return (
    <div>
      <h4 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-text">
        {title}
      </h4>
      <ul className="mt-4 space-y-2.5 text-sm">
        {items.map((it) => (
          <li key={it.label}>
            <Link
              href={it.href}
              className="text-text-sub transition-colors hover:text-gold"
            >
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-text-sub transition-colors hover:border-gold hover:text-gold"
    >
      {children}
    </Link>
  );
}

function TwitterIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M18.244 2H21.5l-7.5 8.57L23 22h-6.844l-5.36-7.013L4.6 22H1.34l8.02-9.17L1 2h7.02l4.847 6.413L18.244 2Zm-1.2 18h1.86L7.04 4H5.07l11.974 16Z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45Z" />
    </svg>
  );
}

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.09.39-1.99 1.03-2.69-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.6 1.03 2.69 0 3.85-2.34 4.7-4.57 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
    </svg>
  );
}

function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M16 6 L20 12 L18 18 L14 18 L12 12 Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      <path
        d="M20 12 L26 14 M12 12 L6 14 M14 18 L11 25 M18 18 L21 25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
