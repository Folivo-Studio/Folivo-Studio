import { Resend } from "resend";
import { format } from "date-fns";

const resend = new Resend(process.env.RESEND_API_KEY);

// ─── Client overdue email ─────────────────────────────────────────────────────

export interface SendDeadlineOverdueClientOptions {
  to: string;
  clientName: string;
  studioName: string;
  projectName: string;
  deadlineDate: Date;
  portalUrl: string;
}

export async function sendDeadlineOverdueClientEmail(
  opts: SendDeadlineOverdueClientOptions
): Promise<void> {
  const deadline  = format(opts.deadlineDate, "d MMM yyyy");
  const preheader = `${opts.projectName} has been paused — your approval deadline passed on ${deadline}.`;

  const fromName    = opts.studioName.length <= 40 ? opts.studioName : "Folivo";
  const fromAddress = process.env.EMAIL_FROM_ADDRESS ?? "noreply@folivo.studio";
  const from        = `${fromName} <${fromAddress}>`;

  await resend.emails.send({
    from,
    to: opts.to,
    subject: `${opts.projectName} has been paused — approval deadline passed`,
    html: overdueClientHtml({ ...opts, deadline, preheader }),
    text: overdueClientText({ ...opts, deadline }),
  });
}

function overdueClientHtml(
  opts: SendDeadlineOverdueClientOptions & { deadline: string; preheader: string }
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Project paused</title>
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
              <p style="margin:0 0 20px;font-size:14px;color:#6B7280;line-height:1.6;">
                Your approval deadline for
                <strong style="color:#111827;font-weight:600;">${opts.projectName}</strong>
                was <strong style="color:#111827;font-weight:600;">${opts.deadline}</strong>,
                and the project hasn&rsquo;t been approved yet — so it&rsquo;s been temporarily paused.
              </p>

              <!-- Notice box -->
              <div style="background:#FDF0EC;border-left:3px solid #C05C35;padding:14px 16px;margin-bottom:28px;border-radius:0 6px 6px 0;">
                <p style="margin:0;font-size:13px;color:#9A3412;line-height:1.6;">
                  <strong>This doesn&rsquo;t mean your project is closed or cancelled.</strong>
                  It simply means the scheduled timeline has ended without a sign-off.
                </p>
              </div>

              <p style="margin:0 0 28px;font-size:14px;color:#6B7280;line-height:1.6;">
                ${opts.studioName} will be in touch to discuss next steps.
                In the meantime, your portal is still available if you&rsquo;d like to review the proof.
              </p>

              <!-- CTA -->
              <a href="${opts.portalUrl}"
                 style="display:inline-block;background:#111827;color:#ffffff;font-size:14px;font-weight:500;text-decoration:none;padding:13px 26px;border-radius:7px;letter-spacing:0.01em;">
                Go to My Portal →
              </a>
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

function overdueClientText(
  opts: SendDeadlineOverdueClientOptions & { deadline: string }
): string {
  return [
    `Hi ${opts.clientName},`,
    "",
    `Your approval deadline for ${opts.projectName} was ${opts.deadline}, and the project hasn't been approved yet — so it's been temporarily paused.`,
    "",
    "This doesn't mean your project is closed or cancelled. It simply means the scheduled timeline has ended without a sign-off.",
    "",
    `${opts.studioName} will be in touch to discuss next steps. In the meantime, your portal is still available if you'd like to review the proof.`,
    "",
    `Go to My Portal: ${opts.portalUrl}`,
    "",
    `Sent by ${opts.studioName} via Folivo.`,
  ].join("\n");
}

// ─── Studio overdue notification ─────────────────────────────────────────────

export interface SendDeadlineOverdueStudioOptions {
  to: string;
  studioName: string;
  projectName: string;
  clientName: string;
  projectUrl: string;
}

export async function sendDeadlineOverdueStudioEmail(
  opts: SendDeadlineOverdueStudioOptions
): Promise<void> {
  await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "Folivo <noreply@folivo.studio>",
    to: opts.to,
    subject: `${opts.projectName} has been paused — approval deadline passed`,
    html: overdueStudioHtml(opts),
    text: overdueStudioText(opts),
  });
}

function overdueStudioHtml(opts: SendDeadlineOverdueStudioOptions): string {
  const preheader = `${opts.projectName} passed its approval deadline and has been automatically paused.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Project paused</title>
</head>
<body style="margin:0;padding:0;background:#F7FAF8;font-family:'Plus Jakarta Sans',system-ui,sans-serif;">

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
              <p style="margin:0 0 8px;font-size:22px;font-weight:600;color:#111827;line-height:1.3;">Project paused</p>
              <p style="margin:0 0 24px;font-size:14px;color:#6B7280;line-height:1.6;">
                <strong style="color:#111827;font-weight:600;">${opts.projectName}</strong>
                (${opts.clientName}) passed its approval deadline and has been automatically paused.
                The client has been notified.
              </p>

              <!-- CTA -->
              <a href="${opts.projectUrl}"
                 style="display:inline-block;background:#111827;color:#ffffff;font-size:14px;font-weight:500;text-decoration:none;padding:13px 26px;border-radius:7px;letter-spacing:0.01em;">
                View Project →
              </a>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 40px;border-top:1px solid #E8EAED;">
              <p style="margin:0;font-size:11px;color:#9CA3AF;line-height:1.6;">
                You&rsquo;re receiving this because you&rsquo;re the owner of
                <strong>${opts.studioName}</strong> on <span style="color:#6B9080;">folivo.</span>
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

function overdueStudioText(opts: SendDeadlineOverdueStudioOptions): string {
  return [
    `Project paused: ${opts.projectName}`,
    "",
    `${opts.projectName} (${opts.clientName}) passed its approval deadline and has been automatically paused. The client has been notified.`,
    "",
    `View Project: ${opts.projectUrl}`,
    "",
    `You're receiving this because you're the owner of ${opts.studioName} on Folivo.`,
  ].join("\n");
}
