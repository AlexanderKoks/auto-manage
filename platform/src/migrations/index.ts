import * as migration_20261213_022736_initial from './20261213_022736_initial';
import * as migration_20261215_190233_s3_fields from './20261215_190233_s3_fields';
import * as migration_20261216_231202_home_hero_car from './20261216_231202_home_hero_car';
import * as migration_20261217_163515_services_details from './20261217_163515_services_details';
import * as migration_20261217_163941_parts_catalog from './20261217_163941_parts_catalog';
import * as migration_20261217_185257_settings_shop_photo_map from './20261217_185257_settings_shop_photo_map';
import * as migration_20261218_005441_home_page_contacts from './20261218_005441_home_page_contacts';
import * as migration_20261219_060148_parts_optional_vehicle from './20261219_060148_parts_optional_vehicle';
import * as migration_20261221_034751_rebrand_donor_cars from './20261221_034751_rebrand_donor_cars';
import * as migration_20261221_215145_booking_places from './20261221_215145_booking_places';
import * as migration_20261222_191640_ebay_category from './20261222_191640_ebay_category';
import * as migration_20261225_000019_parts_ebay_listing from './20261225_000019_parts_ebay_listing';
import * as migration_20261226_015850_ebay_accounts from './20261226_015850_ebay_accounts';
import * as migration_20261226_055921_rename_mila_auto from './20261226_055921_rename_mila_auto';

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
    up: migration_20261216_231202_home_hero_car.up,
    down: migration_20261216_231202_home_hero_car.down,
    name: '20261216_231202_home_hero_car',
  },
  {
    up: migration_20261217_163515_services_details.up,
    down: migration_20261217_163515_services_details.down,
    name: '20261217_163515_services_details',
  },
  {
    up: migration_20261217_163941_parts_catalog.up,
    down: migration_20261217_163941_parts_catalog.down,
    name: '20261217_163941_parts_catalog',
  },
  {
    up: migration_20261217_185257_settings_shop_photo_map.up,
    down: migration_20261217_185257_settings_shop_photo_map.down,
    name: '20261217_185257_settings_shop_photo_map',
  },
  {
    up: migration_20261218_005441_home_page_contacts.up,
    down: migration_20261218_005441_home_page_contacts.down,
    name: '20261218_005441_home_page_contacts',
  },
  {
    up: migration_20261219_060148_parts_optional_vehicle.up,
    down: migration_20261219_060148_parts_optional_vehicle.down,
    name: '20261219_060148_parts_optional_vehicle',
  },
  {
    up: migration_20261221_034751_rebrand_donor_cars.up,
    down: migration_20261221_034751_rebrand_donor_cars.down,
    name: '20261221_034751_rebrand_donor_cars',
  },
  {
    up: migration_20261221_215145_booking_places.up,
    down: migration_20261221_215145_booking_places.down,
    name: '20261221_215145_booking_places',
  },
  {
    up: migration_20261222_191640_ebay_category.up,
    down: migration_20261222_191640_ebay_category.down,
    name: '20261222_191640_ebay_category',
  },
  {
    up: migration_20261225_000019_parts_ebay_listing.up,
    down: migration_20261225_000019_parts_ebay_listing.down,
    name: '20261225_000019_parts_ebay_listing',
  },
  {
    up: migration_20261226_015850_ebay_accounts.up,
    down: migration_20261226_015850_ebay_accounts.down,
    name: '20261226_015850_ebay_accounts',
  },
  {
    up: migration_20261226_055921_rename_mila_auto.up,
    down: migration_20261226_055921_rename_mila_auto.down,
    name: '20261226_055921_rename_mila_auto'
  },
];
