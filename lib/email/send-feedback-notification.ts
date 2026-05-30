import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendFeedbackNotificationOptions {
  to: string;
  studioName: string;
  clientName: string;
  projectName: string;
  roundNumber: number;
  decision: "approved" | "changes_requested";
  projectUrl: string;
}

export async function sendFeedbackNotificationEmail(opts: SendFeedbackNotificationOptions): Promise<void> {
  const isApproved = opts.decision === "approved";
  const subjectVerb = isApproved ? "approved" : "requested changes on";

  await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "Folivo <noreply@folivo.studio>",
    to: opts.to,
    subject: `${opts.clientName} has submitted feedback — ${opts.projectName}`,
    html: feedbackNotificationHtml({ ...opts, isApproved, subjectVerb }),
    text: feedbackNotificationText({ ...opts, isApproved }),
  });
}

function feedbackNotificationHtml(
  opts: SendFeedbackNotificationOptions & { isApproved: boolean; subjectVerb: string }
): string {
  const badgeColor = opts.isApproved ? "#4A7C62" : "#9A3412";
  const badgeBg    = opts.isApproved ? "#F0F5F2" : "#FEF0EC";
  const badgeLabel = opts.isApproved ? "Approved ✓" : "Changes Requested";
  const preheader  = opts.isApproved
    ? `${opts.clientName} approved all files in Round ${opts.roundNumber} of ${opts.projectName}.`
    : `${opts.clientName} requested changes on Round ${opts.roundNumber} of ${opts.projectName}.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Feedback received</title>
</head>
<body style="margin:0;padding:0;background:#F7FAF8;font-family:'Plus Jakarta Sans',system-ui,sans-serif;">

  <!-- Preheader: controls inbox preview text -->
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>

  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F7FAF8;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,0.06);overflow:hidden;">

          <!-- Header / Logo -->
          <tr>
            <td style="padding:28px 40px;border-bottom:1px solid #E8EAED;">
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:10px;">
                    <table cellpadding="0" cellspacing="0" style="background:#0E1118;border-radius:8px;width:36px;height:36px;">
                      <tr>
                        <td rowspan="2" style="padding:5px 0 5px 6px;vertical-align:top;">
                          <div style="background:#6B9080;width:11px;height:26px;border-radius:3px;"></div>
                        </td>
                        <td style="padding:5px 6px 2px 3px;vertical-align:top;">
                          <div style="background:#E8EEE9;width:10px;height:11px;border-radius:3px;"></div>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:2px 6px 5px 3px;vertical-align:top;">
                          <div style="background:#3D4555;width:10px;height:11px;border-radius:3px;"></div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td style="vertical-align:middle;">
                    <span style="font-size:17px;font-weight:500;color:#0E1118;letter-spacing:-0.3px;">folivo<span style="color:#6B9080;">.</span></span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 40px 32px;">
              <p style="margin:0 0 8px;font-size:22px;font-weight:600;color:#111827;line-height:1.3;">Feedback received</p>
              <p style="margin:0 0 24px;font-size:14px;color:#6B7280;line-height:1.6;">
                <strong style="color:#111827;font-weight:600;">${opts.clientName}</strong> has submitted feedback on
                Round&nbsp;${opts.roundNumber} of <strong style="color:#111827;font-weight:600;">${opts.projectName}</strong>.
              </p>

              <!-- Decision badge -->
              <div style="margin-bottom:28px;">
                <span style="display:inline-block;background:${badgeBg};color:${badgeColor};font-size:12px;font-weight:600;padding:5px 14px;border-radius:20px;letter-spacing:0.01em;">
                  ${badgeLabel}
                </span>
              </div>

              <!-- CTA -->
              <a href="${opts.projectUrl}"
                 style="display:inline-block;background:#111827;color:#ffffff;font-size:14px;font-weight:500;text-decoration:none;padding:13px 26px;border-radius:7px;letter-spacing:0.01em;">
                View Feedback →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 40px;border-top:1px solid #E8EAED;">
              <p style="margin:0;font-size:11px;color:#9CA3AF;line-height:1.6;">
                You're receiving this because you're the owner of <strong>${opts.studioName}</strong> on
                <span style="color:#6B9080;">folivo.</span>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function feedbackNotificationText(
  opts: SendFeedbackNotificationOptions & { isApproved: boolean }
): string {
  const decision = opts.isApproved ? "Approved ✓" : "Changes Requested";
  return [
    `Feedback received on ${opts.projectName}`,
    "",
    `${opts.clientName} has submitted feedback on Round ${opts.roundNumber}: ${decision}`,
    "",
    `View the feedback: ${opts.projectUrl}`,
    "",
    `You're receiving this because you're the owner of ${opts.studioName} on Folivo.`,
  ].join("\n");
}
