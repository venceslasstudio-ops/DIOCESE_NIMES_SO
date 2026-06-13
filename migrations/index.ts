import * as migration_20260514_010000_rls_payload_kv from './20260514_010000_rls_payload_kv'
import * as migration_20260603_000000_rls_all_tables from './20260603_000000_rls_all_tables'
import * as migration_20260603_010000_supabase_linter_hardening from './20260603_010000_supabase_linter_hardening'
import * as migration_20260603_020000_rls_policies_no_policy from './20260603_020000_rls_policies_no_policy'
import * as migration_20260603_030000_drop_soft_delete_comment_fn from './20260603_030000_drop_soft_delete_comment_fn'
import * as migration_20260612_000000_drop_qr_invitations_export_jobs from './20260612_000000_drop_qr_invitations_export_jobs'
import * as migration_20260612_010000_scheduled_publication from './20260612_010000_scheduled_publication'
import * as migration_20260613_000000_lot2_homelie_tts_review_createdby from './20260613_000000_lot2_homelie_tts_review_createdby'
import * as migration_20260516_000000_missions_collecte_fields from './20260516_000000_missions_collecte_fields'
import * as migration_20260518_120000_wp_synced_versions from './20260518_120000_wp_synced_versions'
import * as migration_20260521_180000_locked_documents_missing_fks from './20260521_180000_locked_documents_missing_fks'
import * as migration_20260521_181000_locked_documents_calendar_tokens_col from './20260521_181000_locked_documents_calendar_tokens_col'
import * as migration_20260507_095519_supabase_bridge from './20260507_095519_supabase_bridge'
import * as migration_20260507_100815_globals from './20260507_100815_globals'
import * as migration_20260507_101800_medias from './20260507_101800_medias'
import * as migration_20260507_103230_paroisses from './20260507_103230_paroisses'
import * as migration_20260507_103324_medias_paroisse from './20260507_103324_medias_paroisse'
import * as migration_20260507_103645_utilisateurs_complete from './20260507_103645_utilisateurs_complete'
import * as migration_20260508_013042 from './20260508_013042'
import * as migration_20260508_020147_0003_annonces from './20260508_020147_0003_annonces'
import * as migration_20260508_022437 from './20260508_022437'
import * as migration_20260508_044925_moderation_tickets from './20260508_044925_moderation_tickets'
import * as migration_20260508_045247_badword_list from './20260508_045247_badword_list'
import * as migration_20260508_053449_homelies_collection from './20260508_053449_homelies_collection'
import * as migration_20260508_054156_intentions_priere_col from './20260508_054156_intentions_priere_col'
import * as migration_20260508_145925_paroisses_nom_court from './20260508_145925_paroisses_nom_court'
import * as migration_20260508_232839_evenements_collection from './20260508_232839_evenements_collection'
import * as migration_20260509_002721_inscriptions_collection from './20260509_002721_inscriptions_collection'
import * as migration_20260510_120000_inscriptions_capacity_trigger from './20260510_120000_inscriptions_capacity_trigger'
import * as migration_20260511_075000_notifications_collection from './20260511_075000_notifications_collection'
import * as migration_20260511_075100_idx_notifications_composite from './20260511_075100_idx_notifications_composite'
import * as migration_20260511_075200_notifications_realtime from './20260511_075200_notifications_realtime'
import * as migration_20260511_093000_digest_runs_collection from './20260511_093000_digest_runs_collection'
import * as migration_20260511_120000_newsletter_subscribers from './20260511_120000_newsletter_subscribers'
import * as migration_20260511_140000_utilisateurs_ios_install_dismissed from './20260511_140000_utilisateurs_ios_install_dismissed'
import * as migration_20260511_160000_settings_digest_pilot from './20260511_160000_settings_digest_pilot'
import * as migration_20260511_170000_notif_dispatched_at_columns from './20260511_170000_notif_dispatched_at_columns'
import * as migration_20260511_170100_evenements_reminders_sent from './20260511_170100_evenements_reminders_sent'
import * as migration_20260511_180000_digest_deliveries from './20260511_180000_digest_deliveries'
import * as migration_20260511_180100_digest_deliveries_complained_at from './20260511_180100_digest_deliveries_complained_at'
import * as migration_20260511_200000_digest_runs_cancelled_by from './20260511_200000_digest_runs_cancelled_by'
import * as migration_20260511_210000_utilisateurs_appearance_prefs from './20260511_210000_utilisateurs_appearance_prefs'
import * as migration_20260511_220000_utilisateurs_privacy_prefs from './20260511_220000_utilisateurs_privacy_prefs'
import * as migration_20260511_220000_qr_invitations from './20260511_220000_qr_invitations'
import * as migration_20260511_220100_blocked_users from './20260511_220100_blocked_users'
import * as migration_20260511_230000_export_jobs from './20260511_230000_export_jobs'
import * as migration_20260511_230100_utilisateurs_deletion_fields from './20260511_230100_utilisateurs_deletion_fields'
import * as migration_20260511_233000_verification_requests from './20260511_233000_verification_requests'
import * as migration_20260511_234200_utilisateurs_warnings_suspended from './20260511_234200_utilisateurs_warnings_suspended'
import * as migration_20260512_120000_add_public_profile_fields from './20260512_120000_add_public_profile_fields'
import * as migration_20260512_200000_evenements_categorie_enums from './20260512_200000_evenements_categorie_enums'
import * as migration_20260512_230000_search_tsvector from './20260512_230000_search_tsvector'
import * as migration_20260513_000000_wp_sync_settings from './20260513_000000_wp_sync_settings'
import * as migration_20260513_000100_wp_synced_fields from './20260513_000100_wp_synced_fields'
import * as migration_20260513_000200_wp_sync_queue from './20260513_000200_wp_sync_queue'
import * as migration_20260513_073000_feuilles_paroissiales from './20260513_073000_feuilles_paroissiales'
import * as migration_20260513_080000_campagnes_donations_cache from './20260513_080000_campagnes_donations_cache'
import * as migration_20260513_100000_paroisse_statut_enrichissement from './20260513_100000_paroisse_statut_enrichissement'
import * as migration_20260514_000000_contacts_urgence_global from './20260514_000000_contacts_urgence_global'

export const migrations = [
  {
    up: migration_20260507_095519_supabase_bridge.up,
    down: migration_20260507_095519_supabase_bridge.down,
    name: '20260507_095519_supabase_bridge',
  },
  {
    up: migration_20260507_100815_globals.up,
    down: migration_20260507_100815_globals.down,
    name: '20260507_100815_globals',
  },
  {
    up: migration_20260507_101800_medias.up,
    down: migration_20260507_101800_medias.down,
    name: '20260507_101800_medias',
  },
  {
    up: migration_20260507_103230_paroisses.up,
    down: migration_20260507_103230_paroisses.down,
    name: '20260507_103230_paroisses',
  },
  {
    up: migration_20260507_103324_medias_paroisse.up,
    down: migration_20260507_103324_medias_paroisse.down,
    name: '20260507_103324_medias_paroisse',
  },
  {
    up: migration_20260507_103645_utilisateurs_complete.up,
    down: migration_20260507_103645_utilisateurs_complete.down,
    name: '20260507_103645_utilisateurs_complete',
  },
  {
    up: migration_20260508_013042.up,
    down: migration_20260508_013042.down,
    name: '20260508_013042',
  },
  {
    up: migration_20260508_020147_0003_annonces.up,
    down: migration_20260508_020147_0003_annonces.down,
    name: '20260508_020147_0003_annonces',
  },
  {
    up: migration_20260508_022437.up,
    down: migration_20260508_022437.down,
    name: '20260508_022437',
  },
  {
    up: migration_20260508_044925_moderation_tickets.up,
    down: migration_20260508_044925_moderation_tickets.down,
    name: '20260508_044925_moderation_tickets',
  },
  {
    up: migration_20260508_045247_badword_list.up,
    down: migration_20260508_045247_badword_list.down,
    name: '20260508_045247_badword_list',
  },
  {
    up: migration_20260508_053449_homelies_collection.up,
    down: migration_20260508_053449_homelies_collection.down,
    name: '20260508_053449_homelies_collection',
  },
  {
    up: migration_20260508_054156_intentions_priere_col.up,
    down: migration_20260508_054156_intentions_priere_col.down,
    name: '20260508_054156_intentions_priere_col',
  },
  {
    up: migration_20260508_145925_paroisses_nom_court.up,
    down: migration_20260508_145925_paroisses_nom_court.down,
    name: '20260508_145925_paroisses_nom_court',
  },
  {
    up: migration_20260508_232839_evenements_collection.up,
    down: migration_20260508_232839_evenements_collection.down,
    name: '20260508_232839_evenements_collection',
  },
  {
    up: migration_20260509_002721_inscriptions_collection.up,
    down: migration_20260509_002721_inscriptions_collection.down,
    name: '20260509_002721_inscriptions_collection',
  },
  {
    up: migration_20260510_120000_inscriptions_capacity_trigger.up,
    down: migration_20260510_120000_inscriptions_capacity_trigger.down,
    name: '20260510_120000_inscriptions_capacity_trigger',
  },
  {
    up: migration_20260511_075000_notifications_collection.up,
    down: migration_20260511_075000_notifications_collection.down,
    name: '20260511_075000_notifications_collection',
  },
  {
    up: migration_20260511_075100_idx_notifications_composite.up,
    down: migration_20260511_075100_idx_notifications_composite.down,
    name: '20260511_075100_idx_notifications_composite',
  },
  {
    up: migration_20260511_075200_notifications_realtime.up,
    down: migration_20260511_075200_notifications_realtime.down,
    name: '20260511_075200_notifications_realtime',
  },
  {
    up: migration_20260511_093000_digest_runs_collection.up,
    down: migration_20260511_093000_digest_runs_collection.down,
    name: '20260511_093000_digest_runs_collection',
  },
  {
    up: migration_20260511_120000_newsletter_subscribers.up,
    down: migration_20260511_120000_newsletter_subscribers.down,
    name: '20260511_120000_newsletter_subscribers',
  },
  {
    up: migration_20260511_140000_utilisateurs_ios_install_dismissed.up,
    down: migration_20260511_140000_utilisateurs_ios_install_dismissed.down,
    name: '20260511_140000_utilisateurs_ios_install_dismissed',
  },
  {
    up: migration_20260511_160000_settings_digest_pilot.up,
    down: migration_20260511_160000_settings_digest_pilot.down,
    name: '20260511_160000_settings_digest_pilot',
  },
  {
    up: migration_20260511_170000_notif_dispatched_at_columns.up,
    down: migration_20260511_170000_notif_dispatched_at_columns.down,
    name: '20260511_170000_notif_dispatched_at_columns',
  },
  {
    up: migration_20260511_170100_evenements_reminders_sent.up,
    down: migration_20260511_170100_evenements_reminders_sent.down,
    name: '20260511_170100_evenements_reminders_sent',
  },
  {
    up: migration_20260511_180000_digest_deliveries.up,
    down: migration_20260511_180000_digest_deliveries.down,
    name: '20260511_180000_digest_deliveries',
  },
  {
    up: migration_20260511_180100_digest_deliveries_complained_at.up,
    down: migration_20260511_180100_digest_deliveries_complained_at.down,
    name: '20260511_180100_digest_deliveries_complained_at',
  },
  {
    up: migration_20260511_200000_digest_runs_cancelled_by.up,
    down: migration_20260511_200000_digest_runs_cancelled_by.down,
    name: '20260511_200000_digest_runs_cancelled_by',
  },
  {
    up: migration_20260511_210000_utilisateurs_appearance_prefs.up,
    down: migration_20260511_210000_utilisateurs_appearance_prefs.down,
    name: '20260511_210000_utilisateurs_appearance_prefs',
  },
  {
    up: migration_20260511_220000_utilisateurs_privacy_prefs.up,
    down: migration_20260511_220000_utilisateurs_privacy_prefs.down,
    name: '20260511_220000_utilisateurs_privacy_prefs',
  },
  {
    up: migration_20260511_220000_qr_invitations.up,
    down: migration_20260511_220000_qr_invitations.down,
    name: '20260511_220000_qr_invitations',
  },
  {
    up: migration_20260511_220100_blocked_users.up,
    down: migration_20260511_220100_blocked_users.down,
    name: '20260511_220100_blocked_users',
  },
  {
    up: migration_20260511_230000_export_jobs.up,
    down: migration_20260511_230000_export_jobs.down,
    name: '20260511_230000_export_jobs',
  },
  {
    up: migration_20260511_230100_utilisateurs_deletion_fields.up,
    down: migration_20260511_230100_utilisateurs_deletion_fields.down,
    name: '20260511_230100_utilisateurs_deletion_fields',
  },
  {
    up: migration_20260511_233000_verification_requests.up,
    down: migration_20260511_233000_verification_requests.down,
    name: '20260511_233000_verification_requests',
  },
  {
    up: migration_20260511_234200_utilisateurs_warnings_suspended.up,
    down: migration_20260511_234200_utilisateurs_warnings_suspended.down,
    name: '20260511_234200_utilisateurs_warnings_suspended',
  },
  {
    up: migration_20260512_120000_add_public_profile_fields.up,
    down: migration_20260512_120000_add_public_profile_fields.down,
    name: '20260512_120000_add_public_profile_fields',
  },
  {
    up: migration_20260512_200000_evenements_categorie_enums.up,
    down: migration_20260512_200000_evenements_categorie_enums.down,
    name: '20260512_200000_evenements_categorie_enums',
  },
  {
    up: migration_20260512_230000_search_tsvector.up,
    down: migration_20260512_230000_search_tsvector.down,
    name: '20260512_230000_search_tsvector',
  },
  {
    up: migration_20260513_000000_wp_sync_settings.up,
    down: migration_20260513_000000_wp_sync_settings.down,
    name: '20260513_000000_wp_sync_settings',
  },
  {
    up: migration_20260513_000100_wp_synced_fields.up,
    down: migration_20260513_000100_wp_synced_fields.down,
    name: '20260513_000100_wp_synced_fields',
  },
  {
    up: migration_20260513_000200_wp_sync_queue.up,
    down: migration_20260513_000200_wp_sync_queue.down,
    name: '20260513_000200_wp_sync_queue',
  },
  {
    up: migration_20260513_073000_feuilles_paroissiales.up,
    down: migration_20260513_073000_feuilles_paroissiales.down,
    name: '20260513_073000_feuilles_paroissiales',
  },
  {
    up: migration_20260513_080000_campagnes_donations_cache.up,
    down: migration_20260513_080000_campagnes_donations_cache.down,
    name: '20260513_080000_campagnes_donations_cache',
  },
  {
    up: migration_20260513_100000_paroisse_statut_enrichissement.up,
    down: migration_20260513_100000_paroisse_statut_enrichissement.down,
    name: '20260513_100000_paroisse_statut_enrichissement',
  },
  {
    up: migration_20260514_000000_contacts_urgence_global.up,
    down: migration_20260514_000000_contacts_urgence_global.down,
    name: '20260514_000000_contacts_urgence_global',
  },
  {
    up: migration_20260514_010000_rls_payload_kv.up,
    down: migration_20260514_010000_rls_payload_kv.down,
    name: '20260514_010000_rls_payload_kv',
  },
  {
    up: migration_20260516_000000_missions_collecte_fields.up,
    down: migration_20260516_000000_missions_collecte_fields.down,
    name: '20260516_000000_missions_collecte_fields',
  },
  {
    up: migration_20260518_120000_wp_synced_versions.up,
    down: migration_20260518_120000_wp_synced_versions.down,
    name: '20260518_120000_wp_synced_versions',
  },
  {
    up: migration_20260521_180000_locked_documents_missing_fks.up,
    down: migration_20260521_180000_locked_documents_missing_fks.down,
    name: '20260521_180000_locked_documents_missing_fks',
  },
  {
    up: migration_20260521_181000_locked_documents_calendar_tokens_col.up,
    down: migration_20260521_181000_locked_documents_calendar_tokens_col.down,
    name: '20260521_181000_locked_documents_calendar_tokens_col',
  },
  {
    up: migration_20260603_000000_rls_all_tables.up,
    down: migration_20260603_000000_rls_all_tables.down,
    name: '20260603_000000_rls_all_tables',
  },
  {
    up: migration_20260603_010000_supabase_linter_hardening.up,
    down: migration_20260603_010000_supabase_linter_hardening.down,
    name: '20260603_010000_supabase_linter_hardening',
  },
  {
    up: migration_20260603_020000_rls_policies_no_policy.up,
    down: migration_20260603_020000_rls_policies_no_policy.down,
    name: '20260603_020000_rls_policies_no_policy',
  },
  {
    up: migration_20260603_030000_drop_soft_delete_comment_fn.up,
    down: migration_20260603_030000_drop_soft_delete_comment_fn.down,
    name: '20260603_030000_drop_soft_delete_comment_fn',
  },
  {
    up: migration_20260612_000000_drop_qr_invitations_export_jobs.up,
    down: migration_20260612_000000_drop_qr_invitations_export_jobs.down,
    name: '20260612_000000_drop_qr_invitations_export_jobs',
  },
  {
    up: migration_20260612_010000_scheduled_publication.up,
    down: migration_20260612_010000_scheduled_publication.down,
    name: '20260612_010000_scheduled_publication',
  },
  {
    up: migration_20260613_000000_lot2_homelie_tts_review_createdby.up,
    down: migration_20260613_000000_lot2_homelie_tts_review_createdby.down,
    name: '20260613_000000_lot2_homelie_tts_review_createdby',
  },
]
