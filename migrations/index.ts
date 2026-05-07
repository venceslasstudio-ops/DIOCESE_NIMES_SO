import * as migration_20260507_095519_supabase_bridge from './20260507_095519_supabase_bridge';
import * as migration_20260507_100815_globals from './20260507_100815_globals';
import * as migration_20260507_101800_medias from './20260507_101800_medias';
import * as migration_20260507_103230_paroisses from './20260507_103230_paroisses';
import * as migration_20260507_103324_medias_paroisse from './20260507_103324_medias_paroisse';
import * as migration_20260507_103645_utilisateurs_complete from './20260507_103645_utilisateurs_complete';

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
    name: '20260507_103645_utilisateurs_complete'
  },
];
