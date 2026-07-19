import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import Navbar from "@/components/Navbar";
import MobileNav from "@/components/MobileNav";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider } from "@/contexts/AuthContext";
import BackgroundFX from "@/components/BackgroundFX";
import ThemeTransitionFX from "@/components/ThemeTransitionFX";
import TouchFX from "@/components/TouchFX";
import CursorTrail from "@/components/CursorTrail";
import CustomCursor from "@/components/CustomCursor";
import OnboardingTour from "@/components/OnboardingTour";

export const metadata: Metadata = {
  title: "SpamShield AI — Spam & Phishing Detection",
  description: "Detect spam, phishing, and malicious emails instantly with AI.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-app text-app antialiased pb-16 md:pb-0">
        <ThemeProvider>
          <AuthProvider>
            <BackgroundFX />
            <ThemeTransitionFX />
            <TouchFX />
            <CursorTrail />
            <CustomCursor />
            <Navbar />
            {children}
            <MobileNav />
            <OnboardingTour />
            <Toaster theme="dark" position="top-right" />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
