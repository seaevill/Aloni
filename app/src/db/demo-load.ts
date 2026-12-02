import { athensToday } from '../plantings/planting';
import { DEMO_FARM_ID } from '../config';
import { activeFarm, dataVersion, db, hasDemo, realFarmId } from './index';
import { importDemo, removeDemo, type PrototypeData } from './import-demo';
import { clearDemoGuide, seedDemoGuide } from './demo-guide';
import { delLocal } from '../repo';
import { demoOrders, mapKey, ordersKey, saveOrders } from '../orders/store';

// The Demo farm's loaders. A separate chunk (see the note in ./index.ts): nothing on the first screen needs it.

export async function loadDemo() {
  const data = (await import('../../../reference/prototype/data.json')).default as unknown as PrototypeData;
  await importDemo(db, data);
  await clearDemoGuide(db); await seedDemoGuide(db);      // the two farmer cases (parsley, wild chicory): phone-local, Demo farm only
  const sample = demoOrders(Date.now()); await saveOrders(db, DEMO_FARM_ID, sample.orders, sample.map);      // a fictional order list, in the demo farm only
  hasDemo.value = true;
  activeFarm.value = DEMO_FARM_ID;
  dataVersion.value++;
}

export async function loadDemoSeason() {
  const data = (await import('../../../reference/prototype/data.json')).default as unknown as PrototypeData;
  await importDemo(db, data);
  await clearDemoGuide(db);                                                   // the classic guide cases are replaced by the season's own records
  const { applySeason } = await import('./demo-season/load');
  await applySeason(db, athensToday(new Date()) ?? '');
  hasDemo.value = true;
  activeFarm.value = DEMO_FARM_ID;
  dataVersion.value++;
}

export async function deleteDemo() {
  await removeDemo(db);
  await clearDemoGuide(db);
  await delLocal(db, ordersKey(DEMO_FARM_ID)); await delLocal(db, mapKey(DEMO_FARM_ID));      // the demo's order sample goes with it
  hasDemo.value = false;
  if (activeFarm.value === DEMO_FARM_ID) activeFarm.value = realFarmId.value;
  dataVersion.value++;
}
