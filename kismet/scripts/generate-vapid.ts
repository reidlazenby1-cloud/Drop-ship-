/**
 * Generates the VAPID key pair for web push.
 *
 *   npm run vapid
 *
 * Paste the output into .env.local (local) or Vercel's environment variables (production), then redeploy.
 * Generate one pair per environment and keep it: changing the keys silently breaks every existing device
 * subscription (members have to turn notifications on again).
 */
import { generateVAPIDKeys } from 'web-push'

const { publicKey, privateKey } = generateVAPIDKeys()
console.log('# Web push (VAPID). Keep the private key secret.')
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${publicKey}`)
console.log(`VAPID_PRIVATE_KEY=${privateKey}`)
console.log('VAPID_SUBJECT=mailto:support@yourdomain.com')
