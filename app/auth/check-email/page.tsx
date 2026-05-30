import type { Metadata } from "next";
import Logo from "@/components/logo";

export const metadata: Metadata = { title: "Check your email" };

export default async function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email: emailParam } = await searchParams;
  const email = emailParam ?? "your email";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="card p-8 text-center">
          {/* Sage envelope icon */}
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-sage-50">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#7C9E8A"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="4" width="20" height="16" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          </div>

          <h1 className="mb-2 text-xl font-light text-ink">Check your email</h1>
          <p className="mb-1 text-sm text-grey-500">
            We sent a sign-in link to
          </p>
          <p className="mb-6 text-sm font-medium text-ink">{email}</p>
          <p className="text-xs text-grey-400">
            The link expires in 15 minutes.{" "}
            <a href="/auth/login" className="text-sage-600 underline-offset-2 hover:underline">
              Send again
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
