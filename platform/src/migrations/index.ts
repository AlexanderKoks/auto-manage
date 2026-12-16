import * as migration_20261213_022736_initial from './20261213_022736_initial';
import * as migration_20261215_190233_s3_fields from './20261215_190233_s3_fields';
import * as migration_20261216_212946_home_hero_spin from './20261216_212946_home_hero_spin';

export const migrations = [
  {
    up: migration_20261213_022736_initial.up,
    down: migration_20261213_022736_initial.down,
    name: '20261213_022736_initial',
  },
  {
    up: migration_20261215_190233_s3_fields.up,
    down: migration_20261215_190233_s3_fields.down,
    name: '20261215_190233_s3_fields',
  },
  {
    up: migration_20261216_212946_home_hero_spin.up,
    down: migration_20261216_212946_home_hero_spin.down,
    name: '20261216_212946_home_hero_spin'
  },
];
