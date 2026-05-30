import type { Metadata } from "next";
import Logo from "@/components/logo";
import LoginForm from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="card p-8">
          <h1 className="mb-1 text-xl text-ink" style={{ fontWeight: 500 }}>Sign in to your studio</h1>
          <p className="mb-6 text-sm text-grey-400" style={{ fontWeight: 400 }}>
            We'll send a sign-in link to your email.
          </p>

          {error && (
            <div className="mb-4 rounded-btn border border-terracotta-100 bg-terracotta-50 px-3 py-2 text-sm text-terracotta-900">
              {decodeURIComponent(error)}
            </div>
          )}

          <LoginForm />
        </div>

        <p className="mt-6 text-center text-xs text-grey-400">
          Powered by{" "}
          <span className="text-sage-600">folivo.</span>
        </p>
      </div>
    </div>
  );
}
