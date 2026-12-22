import { expect, test } from '@playwright/test';
import { athensInput } from './helpers/clock';
import { archivePlanting, boardRow, chipIn, harvestOnce, listCrates7, openDemoDay, ordersTab, sprayOnce, tile7, typeOrder } from './helpers/farm-day';
import { goTab, openWorkerView, showOrdersSection } from './helpers/tabs';
import { settleLayout, tapSettled } from './helpers/settle';
import { openWho } from './helpers/who';
import { closeCutList, openCutList } from './helpers/cut-list';

/*
 * op-6: ONE farm day, walked end to end through the real screens, in the app's DEMO farm (fictional data; no server, no sign-in, a fresh browser profile and the fixed clock 2026-11-20 12:30 Athens in every test).
 * Bora (10 Dec 2026): «ALONI Virtual Farm içerisinde uçtan uca operasyon testlerini oluştur. Gerçek veritabanını kullanma.»  READING (the sağ kol's, NOT yet confirmed by Bora): «Virtual Farm» = the Demo farm.
 * The day is three tests that share the helpers in helpers/farm-day.ts (each starts from a freshly loaded Demo, so a red one says which part broke):
 *   1. spray → REI line and PHI hold (signed label: a date; unsigned label: «άγνωστο», never a date), the held plantings are cuttable on NO screen
 *   2. order → cut → store / direct → «Φορτώθηκε» → archive: every screen says the same cut numbers, the store drops once, an archived planting keeps its crates (A7, A9, E6; #1270)
 *   3. the owner assigns a job, the worker does it on the worker screen, the owner sees it done and not late
 * It only asserts DECIDED behaviour: op-3 invariants that hold or were fixed (A4 #1267, B6/B7 #1269, A7/A9 #1270), the PHI/REI rules of ANAYASA/RULES (unknown = blocked), and the owner/worker split.
 *
 * NOT COVERED until Bora decides (op-3 Q1/Q4/Q5; no skipped or failing test stands in for them, and the wrong current behaviour is NOT asserted):
 *   A1/A2  the same order typed in Aloni AND present in Κλούβες (two client ids) counts twice and its load is debited twice
 *   A3     crates cut for direct dispatch and a load confirmed against them (the store can go below zero). Here the store crop and the direct crop are different crops on purpose
 *   A5     an order cancelled after «Φορτώθηκε» still debits the store
 *   B4/B5  the wording of «Αύριο φεύγουν» for unlinked products and of the board's store number for crates with no destination
 *   C2–C4  stock promised to another client, loads of past days, old or discarded crates: not modelled by the app
 * Two things the Demo cannot do, said openly: the archive button is hidden in the Demo (PlantingSheet `!demo`), so part 2 writes what the button writes (`deleted_at`) straight into the Demo's database; and the Demo has no
 * server, so the server-side halves (RLS, synced records, the worker's own phone) are NOT exercised here.
 * The Demo's numbers (12 plantings to cut, spinach 74 in the store, 157 crates in 7 days, …) are the fixture at this clock; a change of the Demo data changes them here first, which is intended.
 */
test.use({ viewport: { width: 375, height: 812 } });
const FREE_ROWS = '[data-testid="cut"][data-state="free"]';
const DATE = /(Δευ|Τρί|Τετ|Πέμ|Παρ|Σάβ|Κυρ)\s\d{1,2}\s(Ιαν|Φεβ|Μαρ|Απρ|Μαΐ|Ιουν|Ιουλ|Αυγ|Σεπ|Οκτ|Νοε|Δεκ)/;

test('farm day 1/3, spray: the REI line and the PHI hold (signed = a date, unsigned = «άγνωστο», never a date); a held planting is cuttable on no screen', async ({ page }) => {
  const errors = await openDemoDay(page);
  const list = page.getByTestId('sheet-cut');   // the planting rows are read in «Λίστα κοπής»
  const spinach = list.locator(FREE_ROWS).filter({ hasText: 'Σπανάκι' });
  const cutCount = page.getByTestId('num-cut').locator('strong');
  await expect(cutCount).toHaveText('12');                                                       // the Demo at this clock: 12 plantings to cut, two of them spinach
  await openCutList(page);
  await expect(list.locator(FREE_ROWS)).toHaveCount(12);
  await expect(spinach).toHaveCount(2);
  await closeCutList(page);
  await expect(page.getByTestId('rei-line')).toHaveCount(0);

  // 1a. SIGNED label (copper hydroxide on spinach, waiting period 7 days, re-entry 24 h): a re-entry line with a date, and the planting leaves the cut list
  await sprayOnce(page, 'Σπανάκι · Κάτω Κάμπος', 'Υδροξείδιο του χαλκού 35% WG', { signed: true });
  const reiSigned = page.getByTestId('rei-line').filter({ hasText: 'Κάτω Κάμπος' });
  await expect(reiSigned).toContainText('Επανείσοδος έως');
  await expect(reiSigned).toContainText(DATE);
  await expect(reiSigned).toHaveAttribute('data-state', 'running');
  await openCutList(page);
  await expect(spinach).toHaveCount(1);                                                           // the other spinach planting (Πάχη Παραλιακό) is still free
  await expect(spinach).toContainText('Πάχη Παραλιακό');
  await expect(list.locator('[data-testid="cut"]').filter({ hasText: 'Σπανάκι' }).filter({ hasText: 'Κάτω Κάμπος' })).not.toHaveAttribute('data-state', 'free');
  await expect(list.locator(FREE_ROWS)).toHaveCount(Number(await cutCount.innerText()));        // the number on the button is the number of free rows, nothing else
  await closeCutList(page);

  // 1b. UNSIGNED label (mandipropamid on spinach: values typed in the Demo but no agronomist's signature): «άγνωστο», never a date, never cuttable
  await sprayOnce(page, 'Σπανάκι · Πάχη Παραλιακό', 'Μανδιπροπαμίδη 25% SC', { signed: false, dose: '0,06', unit: 'L/στρ.' });
  const reiUnsigned = page.getByTestId('rei-line').filter({ hasText: 'Πάχη Παραλιακό' });
  await expect(reiUnsigned).toHaveText('Πάχη Παραλιακό · Επανείσοδος: άγνωστο');
  await expect(reiUnsigned).toHaveAttribute('data-state', 'unknown');
  await expect(reiUnsigned).not.toContainText(DATE);
  await openCutList(page);
  await expect(spinach).toHaveCount(0);
  await expect(list.locator(FREE_ROWS)).toHaveCount(Number(await cutCount.innerText()));
  await expect(list.locator('[data-testid="cut"]').filter({ hasText: 'Σπανάκι' })).toHaveCount(2);   // both are still listed, as held, not dropped
  await expect(list.getByTestId('today-held')).toContainText('σε αναμονή');
  await closeCutList(page);

  // 1c. Παραγγελίες: spinach is ordered for tomorrow (12), but of its two plantings none is counted ready; one is held, one unknown; the same sentence on the board and on the crop card
  await ordersTab(page);
  await expect(boardRow(page, 'Σπανάκι').getByTestId('tomorrow-supply')).toHaveText('Έτοιμες φυτεύσεις: 0 · σε αναμονή (δεν μετρούν): 1 · άγνωστες (δεν μετρούν): 1');
  await expect(page.getByTestId('loads-nocut')).toContainText('Σπανάκι');
  await showOrdersSection(page, 'klouves');
  await expect(page.getByTestId('orders-spinach-free')).toContainText('Έτοιμες για κοπή: 0 φυτεύσεις');
  await expect(page.getByTestId('orders-spinach-held')).toContainText('2 (δεν μετρούν)');
  await showOrdersSection(page, 'loads');
  await expect(boardRow(page, 'Μαϊντανός').getByTestId('tomorrow-supply')).toHaveText('Έτοιμες φυτεύσεις: 1 · σε αναμονή (δεν μετρούν): 1 · άγνωστες (δεν μετρούν): 0');   // untouched crops keep their numbers

  // 1d. the crop page: the signed planting names its date (spray day + 7 days), the unsigned one says «άγνωστο» and no date at all
  await goTab(page, 'crops');
  await expect(page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' })).not.toContainText('Χωρίς αναμονή');
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();
  await expect(page.getByTestId('crop-status')).toContainText('Για κοπή: 0 από 2 φυτεύσεις');
  const waits = page.getByTestId('crop-plantings-list').locator('[data-testid="detail-planting"]');
  await expect(waits.filter({ hasText: 'Κάτω Κάμπος' }).getByTestId('planting-wait')).toContainText('Κοπή από Παρ 27 Νοε');
  const unknownWait = waits.filter({ hasText: 'Πάχη Παραλιακό' }).getByTestId('planting-wait');
  await expect(unknownWait).toContainText('Κοπή από: άγνωστο. Η συγκομιδή είναι μπλοκαρισμένη.');
  await expect(unknownWait).not.toContainText(DATE);

  // 1e. the harvest form refuses both, with no way round it
  await goTab(page, 'today');
  await tapSettled(page, 'harvest-open');
  await chipIn(page, 'Κάτω Κάμπος', 'Σπανάκι').click();
  await page.getByTestId('harvest-crates').fill('2');
  await expect(page.getByTestId('harvest-blocked')).toBeVisible();
  await expect(page.getByTestId('harvest-save')).toBeDisabled();
  await chipIn(page, 'Πάχη Παραλιακό', 'Σπανάκι').click();
  await expect(page.getByTestId('harvest-blocked')).toContainText('άγνωστη αναμονή');
  await expect(page.getByTestId('harvest-save')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('farm day 2/3, orders → cut → store / direct → «Φορτώθηκε» → archive: every screen says the same crates, the store drops once, an archived planting keeps its crates', async ({ page }) => {
  const errors = await openDemoDay(page);
  const board = (crop: string) => boardRow(page, crop).getByTestId('tomorrow-facts');
  const storeRow = (crop: string) => page.getByTestId('store-row').filter({ hasText: crop });

  // 2a. an order for tomorrow (one customer, one order: the board counts it once); nothing of the crop is in the store yet, which the board says as «άγνωστο», not 0
  await typeOrder(page, 'Μαρία Παπά', 'dill', 4);
  await goTab(page, 'today');
  await ordersTab(page);
  await expect(board('Άνηθος')).toHaveText('Παραγγέλθηκαν 4 · στην αποθήκη: άγνωστο · σήμερα κόπηκαν 0');
  await showOrdersSection(page, 'store');
  await expect(storeRow('Άνηθος')).toHaveCount(0);
  await showOrdersSection(page, 'dispatch');
  await expect(page.getByTestId('dispatch-tomorrow')).toBeVisible();
  await page.getByTestId('dispatch-tomorrow').click();
  const card = page.getByTestId('dispatch-client').filter({ hasText: 'Μαρία Παπά' });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('Άνηθος: 4');
  await expect(page.getByTestId('dispatch-twin')).toHaveCount(0);
  const tile0 = await tile7(page);
  expect(tile0).toBe(157);                                                                       // the Demo's own crates of the last 7 days, before the day starts

  // 2b. the cut: 6 crates of dill to the store (Γεράνεια Πλαγιά), 3 crates of coriander straight to the truck (Μεσαίο Χωράφι): 9 crates in all
  await goTab(page, 'today');
  await harvestOnce(page, 'Γεράνεια Πλαγιά', 'Άνηθος', 6, 'store');
  await harvestOnce(page, 'Μεσαίο Χωράφι', 'Κόλιανδρο', 3, 'dispatch');
  const said = page.getByTestId('what-happened');
  await expect(said).toContainText('Σήμερα κόπηκαν 9 κλούβες');
  await expect(said).toContainText('Στην αποθήκη μπήκαν 6 κλούβες.');
  await expect(said).toContainText('Απευθείας φορτώθηκαν 3 κλούβες.');

  // 2c. the same numbers on every screen (also run again after the load and after the archive below)
  const sameNumbers = async (storeDill: number) => {
    await ordersTab(page);
    await expect(board('Άνηθος')).toHaveText(`Παραγγέλθηκαν 4 · στην αποθήκη: ${storeDill} · σήμερα κόπηκαν 6`);
    await expect(board('Κόλιανδρο')).toHaveText('Παραγγέλθηκαν 0 · στην αποθήκη: 8 · σήμερα κόπηκαν 3');   // direct crates are cut today, never in the store
    await showOrdersSection(page, 'store');
    await expect(storeRow('Άνηθος')).toContainText(`${storeDill} κλούβες`);
    await expect(storeRow('Κόλιανδρο')).toContainText('8 κλούβες');
    await expect(storeRow('Σπανάκι')).toContainText('74 κλούβες');                                 // untouched crop, untouched store
    expect(await tile7(page)).toBe(tile0 + 9);                                                     // the 7-day tile: the Demo's crates + today's 9
    await showOrdersSection(page, 'klouves');
    await expect(page.getByTestId('orders-dill-free')).toContainText('κόπηκαν σε 7 ημέρες: 15 κλούβες');   // the crop card: the Demo's 9 + today's 6
    await goTab(page, 'crops');
    await expect(listCrates7(page, 'Άνηθος')).toHaveText('15');                                      // the crop list says the same as the card
    await expect(listCrates7(page, 'Κόλιανδρο')).toHaveText('11');                                   // 8 + 3
  };
  await sameNumbers(6);

  // 2d. «Φορτώθηκε» for the store-sourced order: the store goes 6 → 2, once; it stays 2 after closing the sheet and after a reload; no cut number moves
  await ordersTab(page);
  await boardRow(page, 'Άνηθος').getByTestId('tomorrow-open').click();
  const sheet = page.getByTestId('tomorrow-sheet');
  await expect(sheet.getByTestId('tomorrow-store')).toContainText('Στην αποθήκη: 6');
  const loaded = sheet.getByTestId('tomorrow-customer').filter({ hasText: 'Μαρία Παπά' }).locator('xpath=..').getByTestId('tomorrow-loaded');
  await loaded.click();
  await expect(loaded).toContainText('Φορτώθηκε · αναίρεση');
  await expect(sheet.getByTestId('tomorrow-store')).toContainText('Στην αποθήκη: 2');
  await sheet.getByTestId('sheet-close').click();
  await showOrdersSection(page, 'store');
  await expect(storeRow('Άνηθος')).toContainText('2 κλούβες · φορτώθηκαν 4');
  await sameNumbers(2);
  await page.reload();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await sameNumbers(2);

  // 2e. archive the planting the dill came from (Γεράνεια Πλαγιά): its 6 crates still count on every screen (E6, #1270); the other dill planting keeps the crop card alive
  await archivePlanting(page, 'Γεράνεια Πλαγιά', 'dill');
  await page.reload();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'today');
  await expect((await openCutList(page)).locator(FREE_ROWS).filter({ hasText: 'Άνηθος' })).toHaveCount(1);              // the archived planting is no longer a planting to cut
  await closeCutList(page);
  await sameNumbers(2);
  await ordersTab(page);
  await expect(boardRow(page, 'Άνηθος').getByTestId('tomorrow-supply')).toHaveText('Έτοιμες φυτεύσεις: 1 · σε αναμονή (δεν μετρούν): 0 · άγνωστες (δεν μετρούν): 0');
  expect(errors).toEqual([]);
});

test('farm day 3/3, the worker: the owner assigns a spray, the worker does it on the worker screen, the owner sees it done, not late, with its re-entry line', async ({ page }) => {
  const errors = await openDemoDay(page, 'running');            // a clock that ticks from the fixed instant: the worker's 10 s «Αναίρεση» hold is run out with fastForward
  const mine = (n: 'job-planned' | 'worker-job') => page.getByTestId(n).filter({ hasText: 'Πράσο' });

  // 3a. the owner assigns it for today (leek on Κάτω Κάμπος, azoxystrobin: its signed label gives the dose)
  await tapSettled(page, 'job-open');
  await page.getByRole('button', { name: 'Πράσο · Κάτω Κάμπος', exact: true }).click();
  await page.getByRole('button', { name: 'Αζοξυστροβίνη 25% SC', exact: true }).click();
  await page.getByTestId('job-dose-same').click();
  await page.getByRole('button', { name: 'Γιώργος', exact: true }).click();
  await page.getByTestId('job-day-today').click();
  await page.getByTestId('job-save').click();
  await expect(mine('job-planned')).toContainText('Πράσο · Κάτω Κάμπος · Γιώργος');
  await expect(page.getByTestId('jobs-today').getByTestId('job-planned')).toHaveCount(1);        // planned for today: in «Σήμερα», not late
  await expect(page.getByTestId('jobs-overdue')).toHaveCount(0);
  await expect(page.getByTestId('rei-line')).toHaveCount(0);                                      // nothing has been sprayed yet

  // 3b. the worker's screen: the same job, the product and dose are fixed by the owner; «Έγινε» → start time → confirm → 10 s hold → saved
  await goTab(page, 'more');
  await openWorkerView(page);
  await expect(mine('worker-job')).toHaveCount(1);
  await expect(mine('worker-job')).toContainText('Δόση: 0,1 L/στρ.');
  await expect(mine('worker-job').locator('input')).toHaveCount(0);                               // no product or dose input at all
  await mine('worker-job').getByTestId('job-done').click();
  await page.getByTestId('worker-start').fill(await athensInput(page, -3_600_000));
  await page.getByTestId('job-confirm').click();
  await expect(mine('worker-job')).toHaveCount(0);
  await page.clock.fastForward(10_500);
  await expect(page.getByTestId('worker-finished')).toHaveCount(1);
  await page.getByTestId('worker-exit').click();

  // 3c. back on the owner's Σήμερα: done, not planned and not overdue; the same spray is on the day's record and its re-entry line is up
  await goTab(page, 'today');
  await expect(mine('job-planned')).toHaveCount(0);
  await expect(page.getByTestId('jobs-overdue')).toHaveCount(0);
  await expect(page.getByTestId('cut-late')).toHaveCount(0);
  await expect(page.getByTestId('what-happened')).toContainText('Σήμερα έγινε 1 δουλειά: Ψεκασμός στο χωράφι Κάτω Κάμπος με «Αζοξυστροβίνη 25% SC» (Γιώργος).');
  await openWho(page);
  await expect(page.getByTestId('today-done-row').filter({ hasText: 'Ψεκασμός · Πράσο' })).toHaveCount(1);
  const rei = page.getByTestId('rei-line').filter({ hasText: 'Κάτω Κάμπος' });
  await expect(rei).toContainText('Επανείσοδος έως');
  await expect(rei).toHaveAttribute('data-state', 'running');
  await settleLayout(page, 'num-cut');
  const listed = await openCutList(page);
  await expect(listed.locator(FREE_ROWS)).toHaveCount(Number(await page.getByTestId('num-cut').locator('strong').innerText()));   // the number on the button is still the number of free rows
  await expect(listed.locator(FREE_ROWS).filter({ hasText: 'Κάτω Κάμπος' })).toHaveCount(0);       // nothing on the sprayed field is offered for cutting while its re-entry runs
  expect(errors).toEqual([]);
});
