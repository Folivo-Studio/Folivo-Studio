const STEPS = [
  { num: 1, label: "Your brand" },
  { num: 2, label: "Your templates" },
  { num: 3, label: "Your team" },
  { num: 4, label: "You're ready" },
] as const;

interface ProgressBarProps {
  currentStep: number;
}

export default function ProgressBar({ currentStep }: ProgressBarProps) {
  return (
    <div className="flex items-center">
      {STEPS.map((step, i) => {
        const done   = currentStep >  step.num;
        const active = currentStep === step.num;

        // Circle styles
        const circleBg    = done || active ? "#7C9E8A" : "#E8EAED";
        const numberColor = done || active ? "#FFFFFF" : "#9CA3AF";

        // Label styles
        const labelColor  = done || active ? "#7C9E8A" : "#9CA3AF";
        const labelWeight = active ? 500 : 400;

        // Connector line colour
        const lineBg = done ? "#7C9E8A" : "#E8EAED";

        return (
          <div key={step.num} className="flex items-center">
            {/* Dot + label inline */}
            <div className="flex items-center gap-2">
              {/* Numbered / ticked circle */}
              <div
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: circleBg }}
              >
                {done ? (
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                    <path
                      d="M1 4l2.5 2.5L9 1"
                      stroke="#fff"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <span
                    className="text-[11px] font-semibold leading-none"
                    style={{ color: numberColor }}
                  >
                    {step.num}
                  </span>
                )}
              </div>

              {/* Label — same line, right of dot */}
              <span
                className="whitespace-nowrap text-[13px] leading-none"
                style={{ color: labelColor, fontWeight: labelWeight }}
              >
                {step.label}
              </span>
            </div>

            {/* Connector line between steps */}
            {i < STEPS.length - 1 && (
              <div
                className="mx-3 h-px w-8 shrink-0"
                style={{ backgroundColor: lineBg }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
