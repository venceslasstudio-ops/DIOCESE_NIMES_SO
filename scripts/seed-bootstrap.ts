/**
 * Seed bootstrap : crée le super-admin via Supabase Auth Admin API.
 * Le trigger `on_auth_user_created` (story 1.4) crée automatiquement la
 * ligne miroir dans `public.utilisateurs`. On promeut ensuite cet user
 * en `super-admin` côté Payload.
 *
 * Usage : `pnpm seed` (charge .env via tsx --env-file)
 * Idempotent : si l'admin existe déjà (Supabase OU Payload), on s'aligne
 * silencieusement.
 *
 * Login : Magic Link uniquement — plus de password Payload local.
 */
import { createClient } from '@supabase/supabase-js'
import { getPayload } from 'payload'

const RAW_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@nimes-sud.catholique.fr'
const ADMIN_EMAIL = RAW_EMAIL.trim().toLowerCase()

interface DestroyableAdapter {
  destroy?: () => Promise<void> | void
}

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseSecret = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !supabaseSecret) {
    throw new Error(
      "SUPABASE_URL et SUPABASE_SECRET_KEY (ou SUPABASE_SERVICE_ROLE_KEY) doivent être définies pour seeder l'admin.",
    )
  }

  const supabase = createClient(supabaseUrl, supabaseSecret, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const config = (await import('../payload.config')).default
  const payload = await getPayload({ config })

  try {
    // 1) Trouver / créer l'user Supabase
    const { data: list, error: listErr } = await supabase.auth.admin.listUsers({ perPage: 200 })
    if (listErr) throw listErr
    let sbUser = list.users.find((u) => u.email?.toLowerCase() === ADMIN_EMAIL) ?? null

    if (!sbUser) {
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: ADMIN_EMAIL,
        email_confirm: true,
        user_metadata: { full_name: 'Super Admin' },
      })
      if (createErr) throw createErr
      sbUser = created.user
      payload.logger.info(`✓ Super-admin Supabase créé : ${ADMIN_EMAIL}`)
    } else {
      payload.logger.info(`✓ Super-admin Supabase déjà présent (${ADMIN_EMAIL}) — skip create.`)
    }

    // sbUser is always set by this point (found or created)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!sbUser) throw new Error('Impossible de récupérer le super-admin Supabase.')

    // Le trigger Postgres a déjà créé la ligne Payload — on la trouve par supabase_uid.
    // Petit délai défensif pour laisser le trigger s'exécuter sur un createUser.
    await new Promise((r) => setTimeout(r, 200))

    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: { supabase_uid: { equals: sbUser.id } },
      limit: 1,
      overrideAccess: true,
    })

    let payloadUserId: string | number
    if (docs[0]) {
      if (docs[0].role !== 'super-admin' || docs[0].verifie !== true) {
        await payload.update({
          collection: 'utilisateurs',
          id: docs[0].id,
          data: { role: 'super-admin', verifie: true },
          overrideAccess: true,
        })
        payload.logger.info(`✓ Super-admin Payload promu (${ADMIN_EMAIL}).`)
      } else {
        payload.logger.info(`✓ Super-admin Payload déjà à jour — skip.`)
      }
      payloadUserId = docs[0].id
    } else {
      // Cas marginal : trigger non-installé ou désactivé. On crée la ligne manuellement.
      const created = await payload.create({
        collection: 'utilisateurs',
        data: {
          supabase_uid: sbUser.id,
          email: ADMIN_EMAIL,
          nom: 'Super Admin',
          role: 'super-admin',
          verifie: true,
        },
        overrideAccess: true,
      })
      payloadUserId = created.id
      payload.logger.warn(
        '⚠ Aucune ligne Payload trouvée après création Supabase — trigger absent ? Ligne créée manuellement.',
      )
    }

    // 2) Seed des Globals (Settings, Branding, LegalTexts) — idempotent.
    //    Payload crée la rangée global au premier accès ; updateGlobal pose
    //    nos defaults documentés. defaultParish reste null jusqu'à story 1.6.
    try {
      await payload.updateGlobal({
        slug: 'settings',
        data: {
          urgencyPhone: '06 08 93 81 07',
          urgencyLabel: 'Veille obsèques',
          dpoContact: 'dpo@diocese-nimes.fr',
          dioceseDonationsUrl: 'https://donnons-gard-catholique.fr',
          wpDioceseUrl: 'https://nimes-catholique.fr',
          aelfFallbackUrl: 'https://www.aelf.org/office-messe',
          enableMaintenance: false,
        },
        overrideAccess: true,
      })
      await payload.updateGlobal({
        slug: 'branding',
        data: {
          appName: 'Paroisse Nîmes Sud-Ouest',
          appShortName: 'Nîmes Sud-Ouest Catho',
          metaDescription: 'Paroisse Nîmes Sud-Ouest — communauté des 5 paroisses catholiques.',
        },
        overrideAccess: true,
      })
      const placeholderRich = {
        root: {
          type: 'root',
          format: '' as const,
          indent: 0,
          version: 1,
          direction: null,
          children: [
            {
              type: 'paragraph',
              format: '' as const,
              indent: 0,
              version: 1,
              direction: null,
              children: [
                {
                  type: 'text',
                  detail: 0,
                  format: 0,
                  mode: 'normal',
                  style: '',
                  text: 'À rédiger (story 9.7).',
                  version: 1,
                },
              ],
            },
          ],
        },
      }
      await payload.updateGlobal({
        slug: 'legal-texts',
        data: {
          mentionsLegales: placeholderRich,
          mentionsLegalesVersion: '2026-05-07',
          cgu: placeholderRich,
          cguVersion: '2026-05-07',
          confidentialite: placeholderRich,
          confidentialiteVersion: '2026-05-07',
          requireReacceptance: false,
        },
        overrideAccess: true,
      })
      payload.logger.info('✓ Globals seedées (Settings, Branding, LegalTexts).')
    } catch (e) {
      payload.logger.warn(`⚠ Seed des Globals échoué (non bloquant) : ${(e as Error).message}`)
    }

    process.stdout.write(
      '\n' +
        '════════════════════════════════════════════════════════════════════════\n' +
        '  ✓ Super-admin prêt\n' +
        '────────────────────────────────────────────────────────────────────────\n' +
        `  Email          : ${ADMIN_EMAIL}\n` +
        `  Supabase UID   : ${sbUser.id}\n` +
        `  Payload ID     : ${String(payloadUserId)}\n` +
        '  Login          : Magic Link via /admin-login (pas de password)\n' +
        '════════════════════════════════════════════════════════════════════════\n',
    )
  } finally {
    const adapter = payload.db as unknown as DestroyableAdapter
    if (typeof adapter.destroy === 'function') await adapter.destroy()
  }
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error('❌ Échec du seed bootstrap :', err)
    process.exit(1)
  })
