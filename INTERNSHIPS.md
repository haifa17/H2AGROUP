# Internship applications

The Internships navigation link opens `/candidature` in the same tab. The application form is a separate page, with the blue photographic banner, centered heading, rounded fields, and three outlined form sections from the supplied Infotel reference. The original homepage contains no internship form.

Applicants provide personal and internship details, a required CV, an optional cover letter (2 MB per file), a message of up to 800 characters, and consent. Applications are emailed to contact@h2a-group.com with the original documents attached. Replies go to the applicant.

## LWS setup

The server settings are prepared in `.env.local`: mail.h2a-group.com, port 465, TLS, and contact@h2a-group.com as the username and sender. Enter the mailbox password in SMTP_PASSWORD privately, then restart the server. Add the same values to the deployment environment when publishing. Keep passwords out of client-side variables and version control.

If sending fails, the server log line `Application delivery failed` includes the nodemailer error code: `EAUTH` / `535` means a wrong password; `ETIMEDOUT`, `ECONNECTION`, or `ESOCKET` means host, port, or TLS settings. Applicant details are never logged.

Without the password, development mode clearly labels submissions as local previews and saves `.eml` files under `.local/applications/`; no email is sent. Production refuses submissions until SMTP is configured. SMTP acceptance does not guarantee inbox delivery.

The endpoint enforces required fields, consent, file sizes and basic signatures, bounded request size, same-origin browser requests, a honeypot, and a per-instance rate limit. For multiple server instances, use a shared rate-limit store and a trusted forwarding proxy.

The banner image is from the reference supplied for this page: https://infotel.com/candidature/
