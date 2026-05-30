"use client";

export default function BillingPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-base font-semibold text-ink">Billing & Plan</h2>
        <p className="mt-0.5 text-sm text-grey-400">Manage your subscription and usage.</p>
      </div>

      {/* Plan card */}
      <div className="rounded-card border border-grey-border bg-white p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <p className="text-sm font-semibold text-ink">Studio Pro</p>
              <span className="badge-sage">Active</span>
            </div>
            <p className="text-[12px] text-grey-400">
              Unlimited projects · 5 team members · 20GB storage · Make it yours
            </p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-base font-semibold text-ink">$49</p>
            <p className="text-[11px] text-grey-400">per month</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-grey-divider pt-4">
          <p className="text-[11px] text-grey-400">Next billing date: 1 Jun 2026</p>
          <button className="text-sm font-medium text-sage-600 hover:text-sage-900 transition-colors">
            Upgrade Plan →
          </button>
        </div>
      </div>

      {/* End subscription */}
      <button className="text-left text-[12px] text-grey-400 hover:text-ink transition-colors">
        End Subscription
      </button>

      {/* Usage */}
      <div className="rounded-card border border-grey-border bg-white p-5">
        <p className="mb-5 text-sm font-semibold text-ink">Usage</p>
        <div className="flex flex-col gap-5">
          <UsageBar label="Storage" used={4.2} total={20} unit="GB" />
          <UsageBar label="Team members" used={2} total={5} unit="" />
        </div>
      </div>
    </div>
  );
}

function UsageBar({
  label,
  used,
  total,
  unit,
}: {
  label: string;
  used: number;
  total: number;
  unit: string;
}) {
  const pct = Math.min((used / total) * 100, 100);
  const urgent = pct >= 80;

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="text-[11px] text-grey-400">
          {used}{unit} of {total}{unit}
        </p>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-grey-light">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${pct}%`,
            backgroundColor: urgent ? "#C05C35" : "#7C9E8A",
          }}
        />
      </div>
    </div>
  );
}
