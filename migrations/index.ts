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
]
