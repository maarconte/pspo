/**
 * Sends the inactivity email (STU-31) to one user, for testing, without
 * running the daily job (which would email every eligible user). Uses the
 * same template, subject and signed "Oui je suis certifié" link.
 *
 * Needs the SMTP_* and CERTIFICATION_LINK_SECRET values as env vars (same
 * as the deployed functions) and the service account key (see
 * scripts/lib/firebaseAdmin.js). Run `npm run build` first.
 *
 * Usage (from the functions/ directory):
 *   npm run send-test-inactivity-email -- <email> [--step=1|2|3] [--local]
 *
 * --local points the links at http://localhost:3000 instead of GitHub Pages.
 * It does not touch the user's reminder tracking (users/{uid}.inactivityEmails).
 */

const nodemailer = require("nodemailer");
const { admin, initAdminApp } = require("./lib/firebaseAdmin");
const {
  buildReminderEmailHtml,
  createCertificationToken,
  REMINDER_SUBJECTS,
} = require("../lib/certification");

async function main() {
  const [email] = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  const stepArg = process.argv.find((arg) => arg.startsWith("--step="));
  const step = stepArg ? Number(stepArg.split("=")[1]) : 1;
  const appUrl = process.argv.includes("--local")
    ? "http://localhost:3000/#"
    : "https://maarconte.github.io/pspo/#";
  const secret = process.env.CERTIFICATION_LINK_SECRET?.trim();
  const missing = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"].filter((name) => !process.env[name]);

  if (!email || !secret || missing.length > 0 || ![1, 2, 3].includes(step)) {
    console.error(
      "Usage: npm run send-test-inactivity-email -- <email> [--step=1|2|3] [--local]\n" +
        "Env: SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, CERTIFICATION_LINK_SECRET"
    );
    process.exit(1);
  }

  initAdminApp();
  const user = await admin.auth().getUserByEmail(email);
  const token = createCertificationToken(user.uid, secret);
  const certifyUrl = `${appUrl}/certification?token=${encodeURIComponent(token)}`;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? "587"),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await transporter.sendMail({
    from: `"Study Group" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `[TEST] ${REMINDER_SUBJECTS[step - 1]}`,
    html: buildReminderEmailHtml(certifyUrl, appUrl),
  });
  console.log(`Email ${step}/3 sent to ${email}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
