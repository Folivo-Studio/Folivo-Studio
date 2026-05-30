import { Resend } from "resend";
import { format } from "date-fns";

const resend = new Resend(process.env.RESEND_API_KEY);

export interface SendDeadlineReminderOptions {
  to: string;
  clientName: string;
  studioName: string;
  projectName: string;
  daysRemaining: number; // 1–5
  deadlineDate: Date;
  portalUrl: string;
}

function dayLabel(days: number): string {
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

export async function sendDeadlineReminderEmail(opts: SendDeadlineReminderOptions): Promise<void> {
  const deadline = format(opts.deadlineDate, "d MMM yyyy");
  const dayText  = dayLabel(opts.daysRemaining);
  const preheader = `Your approval for ${opts.projectName} is due ${dayText}.`;

  const fromName    = opts.studioName.length <= 40 ? opts.studioName : "Folivo";
  const fromAddress = process.env.EMAIL_FROM_ADDRESS ?? "noreply@folivo.studio";
  const from        = `${fromName} <${fromAddress}>`;

  await resend.emails.send({
    from,
    to: opts.to,
    subject: `Your approval is due ${dayText} — ${opts.projectName}`,
    html: reminderHtml({ ...opts, deadline, dayText, preheader }),
    text: reminderText({ ...opts, deadline, dayText }),
  });
}

function reminderHtml(
  opts: SendDeadlineReminderOptions & { deadline: string; dayText: string; preheader: string }
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Approval reminder</title>
</head>
<body style="margin:0;padding:0;background:#F7FAF8;font-family:'Plus Jakarta Sans',system-ui,sans-serif;">

  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${opts.preheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>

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
              <p style="margin:0 0 8px;font-size:22px;font-weight:600;color:#111827;line-height:1.3;">Hi ${opts.clientName},</p>
              <p style="margin:0 0 24px;font-size:14px;color:#6B7280;line-height:1.6;">
                Just a heads-up — your approval for
                <strong style="color:#111827;font-weight:600;">${opts.projectName}</strong>
                is due <strong style="color:#111827;font-weight:600;">${opts.deadline}</strong>
                (${opts.dayText}).
              </p>

              <p style="margin:0 0 28px;font-size:14px;color:#6B7280;line-height:1.6;">
                ${opts.studioName} needs your sign-off by that date to keep the project on schedule.
                If you have any final changes before approving, now is the time to leave them.
              </p>

              <!-- CTA -->
              <a href="${opts.portalUrl}"
                 style="display:inline-block;background:#111827;color:#ffffff;font-size:14px;font-weight:500;text-decoration:none;padding:13px 26px;border-radius:7px;letter-spacing:0.01em;">
                Review &amp; Approve →
              </a>

              <p style="margin:24px 0 0;font-size:12px;color:#9CA3AF;line-height:1.6;">
                Questions? Reach out to ${opts.studioName} directly.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 40px;border-top:1px solid #E8EAED;">
              <p style="margin:0;font-size:11px;color:#9CA3AF;line-height:1.6;">
                Sent by <strong>${opts.studioName}</strong> via <span style="color:#6B9080;">folivo.</span>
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

function reminderText(
  opts: SendDeadlineReminderOptions & { deadline: string; dayText: string }
): string {
  return [
    `Hi ${opts.clientName},`,
    "",
    `Just a heads-up — your approval for ${opts.projectName} is due ${opts.deadline} (${opts.dayText}).`,
    "",
    `${opts.studioName} needs your sign-off by that date to keep the project on schedule. If you have any final changes before approving, now is the time to leave them.`,
    "",
    `Review & Approve: ${opts.portalUrl}`,
    "",
    `Questions? Reach out to ${opts.studioName} directly.`,
    "",
    `Sent by ${opts.studioName} via Folivo.`,
  ].join("\n");
}
