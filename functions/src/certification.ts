import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as nodemailer from 'nodemailer';
import { createHmac, timingSafeEqual } from 'crypto';

/**
 * STU-31 — Email "décrochage / certifié ?".
 *
 * Chaque jour, les comptes "client" inactifs depuis 15, 30 puis 45 jours
 * (dernière activité Firebase Auth, comme la colonne Last Active) reçoivent
 * un email leur demandant s'ils ont décroché ou s'ils sont certifiés. Le
 * bouton "Oui je suis certifié" ouvre la page /certification via un lien
 * signé (sans connexion) où l'utilisateur choisit le module ; l'info est
 * stockée dans users/{uid}.certifications et affichée dans Admin > Users.
 * Plus aucun email après J+45, ni pour un utilisateur certifié.
 */

const SMTP_SECRETS = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS'];
/** Clé HMAC des liens "Oui je suis certifié" (firebase functions:secrets:set CERTIFICATION_LINK_SECRET). */
const LINK_SECRET = 'CERTIFICATION_LINK_SECRET';

const APP_URL = 'https://maarconte.github.io/pspo/#';
const DAY_MS = 24 * 60 * 60 * 1000;
/** Jours d'inactivité déclenchant le 1er email puis les relances. */
export const REMINDER_DAYS = [15, 30, 45] as const;
/**
 * Un email n'est envoyé que dans les WINDOW_DAYS jours suivant son seuil :
 * le job quotidien a de la marge en cas d'échec, et les comptes inactifs
 * depuis longtemps au déploiement ne reçoivent pas d'email d'un coup.
 */
const WINDOW_DAYS = 7;
const LINK_VALIDITY_DAYS = 60;

/**
 * Secret des liens, sans espaces ni retour à la ligne autour : créé via
 * `openssl rand ... | firebase functions:secrets:set --data-file=-`, il garde
 * le "\n" final qu'une lecture `$(...)` retire, et les liens générés à la
 * main ne correspondraient plus.
 */
const getLinkSecret = (): string | undefined => process.env[LINK_SECRET]?.trim() || undefined;
const MAX_MODULE_LENGTH = 100;

/** Suivi des emails d'une période d'inactivité, stocké dans users/{uid}.inactivityEmails. */
interface InactivityEmailsState {
	/** Dernière activité (ISO) de la période suivie ; une nouvelle activité remet le suivi à zéro. */
	lastActiveAt: string;
	/** Nombre d'emails déjà envoyés pour cette période (0 à 3). */
	sent: number;
	lastSentAt?: admin.firestore.Timestamp;
}

interface Certification {
	module: string;
	certifiedAt: admin.firestore.Timestamp;
}

// ---------------------------------------------------------------------------
// Règles d'envoi (pures, sans accès Firebase)
// ---------------------------------------------------------------------------

/**
 * Numéro (1 à 3) de l'email à envoyer aujourd'hui, ou 0 si aucun : le seuil
 * atteint le plus récent, s'il est encore dans sa fenêtre et pas déjà envoyé.
 */
export const getDueReminder = (daysInactive: number, alreadySent: number): number => {
	for (let i = REMINDER_DAYS.length - 1; i >= 0; i--) {
		const threshold = REMINDER_DAYS[i];
		if (daysInactive >= threshold) {
			const step = i + 1;
			return daysInactive < threshold + WINDOW_DAYS && step > alreadySent ? step : 0;
		}
	}
	return 0;
};

// ---------------------------------------------------------------------------
// Liens signés
// ---------------------------------------------------------------------------

const base64url = (value: string | Buffer) => Buffer.from(value).toString('base64url');

const sign = (payload: string, secret: string) =>
	createHmac('sha256', secret).update(payload).digest('base64url');

/** Jeton `<payload>.<signature>` où payload = base64url("uid:expiration en ms"). */
export const createCertificationToken = (uid: string, secret: string, now = Date.now()): string => {
	const payload = base64url(`${uid}:${now + LINK_VALIDITY_DAYS * DAY_MS}`);
	return `${payload}.${sign(payload, secret)}`;
};

/** uid du jeton s'il est authentique et non expiré, sinon null. */
export const verifyCertificationToken = (token: string, secret: string, now = Date.now()): string | null => {
	const [payload, signature] = token.split('.');
	if (!payload || !signature) return null;

	const expected = Buffer.from(sign(payload, secret));
	const received = Buffer.from(signature);
	if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;

	const [uid, expiresAt] = Buffer.from(payload, 'base64url').toString('utf8').split(':');
	if (!uid || !(Number(expiresAt) > now)) return null;
	return uid;
};

// ---------------------------------------------------------------------------
// Email
// ---------------------------------------------------------------------------

export const REMINDER_SUBJECTS = [
	'Toujours en route vers la certification ? — Study Group',
	'Relance : où en êtes-vous ? — Study Group',
	'Dernière relance : êtes-vous certifié ? — Study Group',
];

/** Email "décrochage / certifié ?" ; `appUrl` = racine de l'app (lien « Reprenez l'entraînement »). */
export function buildReminderEmailHtml(certifyUrl: string, appUrl = APP_URL): string {
	return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Êtes-vous certifié ? — Study Group</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f8;font-family:'Libre Franklin',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td style="padding:40px 20px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;margin:0 auto;">
          <tr>
            <td style="background-color:#5236ab;border-radius:12px 12px 0 0;padding:32px 40px;text-align:center;">
              <p style="margin:0;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:-0.3px;">Study Group</p>
              <p style="margin:6px 0 0;font-size:12px;font-weight:400;color:rgba(255,255,255,0.7);letter-spacing:0.5px;text-transform:uppercase;">Certification Scrum</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#ffffff;padding:40px 40px 32px;">
              <p style="margin:0 0 16px;font-size:16px;color:#1a1a2e;font-weight:600;">Bonjour,</p>
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#4b4b6b;">
                Nous avons noté une longue inactivité de votre part : manque de motivation, plus la priorité du moment… ou ça y est, vous êtes certifié !
              </p>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#4b4b6b;">
                Si c'est le cas, dites-le-nous en un clic :
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:28px auto 0;">
                <tr>
                  <td style="border-radius:30px;background-color:#5236ab;">
                    <a href="${certifyUrl}" target="_blank" style="display:inline-block;padding:14px 36px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:30px;">Oui je suis certifié</a>
                  </td>
                </tr>
              </table>
              <p style="margin:28px 0 0;font-size:14px;line-height:1.6;color:#8888aa;text-align:center;">
                Pas encore ? <a href="${appUrl}/" target="_blank" style="color:#5236ab;font-weight:600;">Reprenez l'entraînement</a>, vous y êtes presque.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8f8fc;border-radius:0 0 12px 12px;padding:24px 40px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#ccccdd;">© Study Group — Agile Training</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Job quotidien
// ---------------------------------------------------------------------------

export const sendInactivityEmails = functions
	.runWith({ secrets: [...SMTP_SECRETS, LINK_SECRET], timeoutSeconds: 300 })
	.pubsub.schedule('every day 09:00')
	.timeZone('Europe/Paris')
	.onRun(async () => {
		const db = admin.firestore();
		const secret = getLinkSecret();
		if (!secret) {
			functions.logger.error(`Secret ${LINK_SECRET} manquant, aucun email envoyé`);
			return;
		}

		const clients = await db.collection('users').where('role', '==', 'client').get();
		const clientDocs = new Map(clients.docs.map((d) => [d.id, d]));

		const transporter = nodemailer.createTransport({
			host: process.env.SMTP_HOST,
			port: Number(process.env.SMTP_PORT ?? '587'),
			secure: process.env.SMTP_SECURE === 'true',
			auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
		});

		const now = Date.now();
		let sentCount = 0;
		let pageToken: string | undefined;

		do {
			const page = await admin.auth().listUsers(1000, pageToken);
			for (const user of page.users) {
				const doc = clientDocs.get(user.uid);
				if (!doc || !user.email || user.disabled) continue;

				const data = doc.data();
				const certifications = (data.certifications ?? []) as Certification[];
				if (certifications.length > 0) continue;

				const lastActive =
					user.metadata.lastRefreshTime || user.metadata.lastSignInTime || user.metadata.creationTime;
				const lastActiveAt = new Date(lastActive).toISOString();
				const state = data.inactivityEmails as InactivityEmailsState | undefined;
				// Nouvelle période d'inactivité : l'utilisateur est revenu depuis le dernier suivi.
				const alreadySent = state?.lastActiveAt === lastActiveAt ? state.sent : 0;

				const daysInactive = Math.floor((now - new Date(lastActive).getTime()) / DAY_MS);
				const step = getDueReminder(daysInactive, alreadySent);
				if (step === 0) continue;

				const token = createCertificationToken(user.uid, secret, now);
				const certifyUrl = `${APP_URL}/certification?token=${encodeURIComponent(token)}`;

				try {
					await transporter.sendMail({
						from: `"Study Group" <${process.env.SMTP_USER}>`,
						to: user.email,
						// Premier email de la période : jamais un objet "Relance".
						subject: REMINDER_SUBJECTS[alreadySent === 0 ? 0 : step - 1],
						html: buildReminderEmailHtml(certifyUrl),
					});
					await doc.ref.set(
						{
							inactivityEmails: {
								lastActiveAt,
								sent: step,
								lastSentAt: admin.firestore.FieldValue.serverTimestamp(),
							},
						},
						{ merge: true },
					);
					sentCount++;
				} catch (error) {
					functions.logger.error(`Email d'inactivité non envoyé à ${user.uid}:`, error);
				}
			}
			pageToken = page.pageToken;
		} while (pageToken);

		functions.logger.info(`Emails d'inactivité envoyés : ${sentCount}`);
	});

// ---------------------------------------------------------------------------
// Confirmation depuis la page /certification
// ---------------------------------------------------------------------------

/**
 * Enregistre la certification d'un utilisateur à partir du lien signé de
 * l'email (pas de connexion requise). Ajoute le module à
 * users/{uid}.certifications (sans doublon), ce qui stoppe les relances.
 * Crée le document users s'il manque (comptes antérieurs à onUserCreated).
 */
export const confirmCertification = functions
	.runWith({ secrets: [LINK_SECRET] })
	.https.onCall(async (data) => {
		const { token, module } = (data ?? {}) as { token?: unknown; module?: unknown };
		const secret = getLinkSecret();

		if (!secret) {
			functions.logger.error(`Secret ${LINK_SECRET} manquant`);
			throw new functions.https.HttpsError('failed-precondition', 'Service indisponible');
		}
		if (typeof token !== 'string') {
			throw new functions.https.HttpsError('invalid-argument', 'Lien invalide');
		}
		const uid = verifyCertificationToken(token, secret);
		if (!uid) {
			throw new functions.https.HttpsError('permission-denied', 'Lien invalide ou expiré');
		}
		if (typeof module !== 'string' || !module.trim() || module.length > MAX_MODULE_LENGTH) {
			throw new functions.https.HttpsError('invalid-argument', 'Module invalide');
		}

		// Le compte Auth fait foi : un lien ne doit pas recréer un utilisateur supprimé.
		const authUser = await admin.auth().getUser(uid).catch(() => null);
		if (!authUser) {
			throw new functions.https.HttpsError('not-found', 'Utilisateur introuvable');
		}

		const userRef = admin.firestore().collection('users').doc(uid);
		await admin.firestore().runTransaction(async (tx) => {
			const snapshot = await tx.get(userRef);
			const certifications = (snapshot.get('certifications') ?? []) as Certification[];
			if (certifications.some((c) => c.module === module.trim())) return;

			const certification = { module: module.trim(), certifiedAt: admin.firestore.Timestamp.now() };
			if (snapshot.exists) {
				tx.update(userRef, { certifications: [...certifications, certification] });
			} else {
				// Comptes créés avant onUserCreated (sans document users) : on crée le profil.
				tx.set(userRef, {
					email: authUser.email ?? null,
					role: authUser.customClaims?.role ?? 'client',
					createdAt: admin.firestore.Timestamp.fromDate(new Date(authUser.metadata.creationTime)),
					updatedAt: admin.firestore.FieldValue.serverTimestamp(),
					certifications: [certification],
				});
			}
		});

		functions.logger.info(`Certification "${module.trim()}" enregistrée pour ${uid}`);
		return { success: true };
	});
