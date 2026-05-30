import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendMagicLinkOptions {
  to: string;
  magicUrl: string;
}

export async function sendMagicLinkEmail({
  to,
  magicUrl,
}: SendMagicLinkOptions): Promise<void> {
  await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "Folivo <noreply@folivo.studio>",
    to,
    subject: "Your sign-in link for Folivo",
    html: magicLinkHtml(magicUrl),
    text: magicLinkText(magicUrl),
  });
}

function magicLinkHtml(magicUrl: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sign in to Folivo</title>
</head>
<body style="margin:0;padding:0;background:#F7FAF8;font-family:'Plus Jakarta Sans',system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F7FAF8;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="480" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,0.06);overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:32px 40px 24px;border-bottom:0.5px solid #E8EAED;">
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:10px;">
                    <!-- Folivo logo icon -->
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
                    <span style="font-size:18px;font-weight:500;color:#0E1118;letter-spacing:-0.3px;">folivo<span style="color:#6B9080;">.</span></span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 8px;font-size:22px;font-weight:300;color:#111827;line-height:1.3;">Sign in to your studio.</p>
              <p style="margin:0 0 28px;font-size:14px;color:#6B7280;line-height:1.6;">
                Click the button below to sign in. This link expires in 15 minutes and can only be used once.
              </p>
              <a href="${magicUrl}"
                 style="display:inline-block;background:#111827;color:#ffffff;font-size:16px;font-weight:500;text-decoration:none;padding:14px 28px;border-radius:7px;">
                Sign in to Folivo →
              </a>
              <p style="margin:28px 0 0;font-size:12px;color:#9CA3AF;line-height:1.6;">
                If you didn't request this email, you can safely ignore it.<br />
                Or copy this link: <span style="color:#7C9E8A;word-break:break-all;">${magicUrl}</span>
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:20px 40px;border-top:0.5px solid #E8EAED;">
              <p style="margin:0;font-size:11px;color:#9CA3AF;">
                Powered by <span style="color:#6B9080;">folivo.</span> — the creative studio client portal.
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

function magicLinkText(magicUrl: string): string {
  return `Sign in to Folivo\n\nClick this link to sign in (expires in 15 minutes):\n\n${magicUrl}\n\nIf you didn't request this, ignore this email.`;
}
