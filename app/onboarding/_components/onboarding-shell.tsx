"use client";

import { useState } from "react";
import Logo from "@/components/logo";
import ProgressBar from "./progress-bar";
import Step1Brand,     { type Step1Data,      DEFAULT_STEP1    } from "./step-1-brand";
import Step2Templates, { type TemplateData,   DEFAULT_STEP2    } from "./step-2-templates";
import Step3Team,      { type PendingMember                    } from "./step-3-team";
import Step4Ready                                                 from "./step-4-ready";
import {
  saveStep1,
  saveStep2,
  saveStep3,
  completeOnboarding,
  skipOnboarding,
} from "../actions";

interface OnboardingShellProps {
  userEmail: string;
  userFullName: string;
}

type Step = 1 | 2 | 3 | 4;

export default function OnboardingShell({ userEmail, userFullName }: OnboardingShellProps) {
  const [step,       setStep]       = useState<Step>(1);
  const [studioId,   setStudioId]   = useState<string | null>(null);
  const [studioSlug, setStudioSlug] = useState<string>("");
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState<string | null>(null);

  // Preserve form data across back-navigation
  const [step1Data,   setStep1Data]   = useState<Step1Data>(DEFAULT_STEP1);
  const [step2Data,   setStep2Data]   = useState<TemplateData[]>(DEFAULT_STEP2);
  const [step3Data,   setStep3Data]   = useState<PendingMember[]>([]);

  // ─── Handlers ──────────────────────────────────────────────────────────────

  async function handleStep1(data: Step1Data) {
    setLoading(true);
    setError(null);
    try {
      // Convert File to base64 data URL (server actions can't receive File objects)
      let logoUrl: string | null = data.logoPreviewUrl;
      if (data.logoFile) {
        logoUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload  = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(data.logoFile!);
        });
      }

      const result = await saveStep1({
        studioName: data.studioName,
        logoUrl,
        brandColors: data.brandColors.map(({ label, hex }) => ({ label, hex })),
      });

      setStudioId(result.studioId);
      setStudioSlug(result.studioSlug);
      setStep1Data(data);
      setStep(2);
    } catch (err) {
      setError("Something went wrong saving your brand. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleStep2(templates: TemplateData[]) {
    setLoading(true);
    setError(null);
    try {
      if (!studioId) return;
      await saveStep2(
        studioId,
        templates.map(({ emoji, name, revisionRounds, deadlineDays }) => ({
          emoji, name, revisionRounds, deadlineDays,
        })),
      );
      setStep2Data(templates);
      setStep(3);
    } catch (err) {
      setError("Something went wrong saving your templates. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleStep3(members: PendingMember[]) {
    setLoading(true);
    setError(null);
    try {
      if (!studioId) return;
      if (members.length > 0) {
        await saveStep3(
          studioId,
          members.map(({ fullName, email, role }) => ({ fullName, email, role })),
        );
      }
      setStep3Data(members);
      setStep(4);
    } catch (err) {
      setError("Something went wrong saving your team. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleComplete() {
    if (!studioId) return;
    setLoading(true);
    setError(null);
    try {
      await completeOnboarding(studioId); // redirects to /dashboard
    } catch (err) {
      setError("Something went wrong. Please try again.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSkip() {
    setLoading(true);
    try {
      await skipOnboarding(); // redirects to /dashboard
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  }

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#F7FAF8" }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-8 py-5">
        <Logo />
        <button
          type="button"
          onClick={handleSkip}
          disabled={loading}
          className="text-sm transition-colors"
          style={{ color: "#9CA3AF" }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "#6B7280")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#9CA3AF")}
        >
          Skip setup →
        </button>
      </div>

      {/* Progress bar */}
      <div className="flex justify-center py-2 pb-8">
        <ProgressBar currentStep={step} />
      </div>

      {/* Step card */}
      <div className="mx-auto w-full max-w-xl px-4 pb-16">
        {error && (
          <div
            className="mb-4 rounded-card border px-4 py-3 text-sm"
            style={{
              borderColor: "#FADED6",
              backgroundColor: "#FDF0EC",
              color: "#9A3412",
            }}
          >
            {error}
          </div>
        )}

        {step === 1 && (
          <Step1Brand
            initialData={step1Data}
            onContinue={handleStep1}
            loading={loading}
          />
        )}

        {step === 2 && (
          <Step2Templates
            initialData={step2Data}
            onContinue={handleStep2}
            onBack={() => setStep(1)}
            loading={loading}
          />
        )}

        {step === 3 && (
          <Step3Team
            ownerName={userFullName}
            ownerEmail={userEmail}
            initialMembers={step3Data}
            onContinue={handleStep3}
            onBack={() => setStep(2)}
            loading={loading}
          />
        )}

        {step === 4 && (
          <Step4Ready
            studioSlug={studioSlug}
            onComplete={handleComplete}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
}
