/**
 * Prints a "Oui je suis certifié" link (STU-31) for one user, to test the
 * /certification page without waiting for — or triggering — the daily
 * inactivity email job, which would email real users.
 *
 * The link is signed with the same secret as the deployed functions, so
 * confirming it records a real certification on that user (users/{uid}).
 * Use your own test account.
 *
 * Setup (one time): see functions/scripts/lib/firebaseAdmin.js, and
 * `npm run build` so lib/certification.js exists.
 *
 * Usage (from the functions/ directory):
 *   CERTIFICATION_LINK_SECRET=<secret> npm run certification-link -- <email> [--local]
 *
 * --local points the link at http://localhost:3000 (npm run dev) instead of
 * the GitHub Pages app. Get the secret with:
 *   firebase functions:secrets:access CERTIFICATION_LINK_SECRET
 */

const { admin, initAdminApp } = require("./lib/firebaseAdmin");
const { createCertificationToken } = require("../lib/certification");

async function main() {
  const [email] = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  const isLocal = process.argv.includes("--local");
  // Trimmed like in the functions (see getLinkSecret in src/certification.ts).
  const secret = process.env.CERTIFICATION_LINK_SECRET?.trim();

  if (!email || !secret) {
    console.error(
      "Usage: CERTIFICATION_LINK_SECRET=<secret> npm run certification-link -- <email> [--local]"
    );
    process.exit(1);
  }

  initAdminApp();
  const user = await admin.auth().getUserByEmail(email);
  const token = createCertificationToken(user.uid, secret);
  const base = isLocal ? "http://localhost:3000/#" : "https://maarconte.github.io/pspo/#";
  console.log(`${base}/certification?token=${encodeURIComponent(token)}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
