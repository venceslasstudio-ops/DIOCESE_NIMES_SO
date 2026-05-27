// Configuration @opennextjs/cloudflare — déploiement Next.js sur Cloudflare Workers.
// Doc : https://opennext.js.org/cloudflare
import { defineCloudflareConfig } from '@opennextjs/cloudflare'

export default defineCloudflareConfig({
  // incrementalCache : par défaut (mémoire du worker), suffisant pour démarrer.
  // À upgrader vers r2IncrementalCache si on a besoin d'ISR/SSG cache partagé entre instances.
  // Voir https://opennext.js.org/cloudflare/caching
})
