import { Sidebar } from "@/components/dashboard/Sidebar";
import { BottomNav } from "@/components/dashboard/BottomNav";
import { OnboardingModal } from "@/components/OnboardingModal";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-surface">
      {/* Desktop sidebar */}
      <Sidebar />

      {/* Main content — offset for sidebar from md, padded for bottom nav on mobile */}
      <main className="md:pl-60">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 pb-nav-safe md:pb-8">
          {children}
        </div>
      </main>

      {/* Mobile bottom tab bar */}
      <BottomNav />

      {/* First-time onboarding modal */}
      <OnboardingModal />
    </div>
  );
}
