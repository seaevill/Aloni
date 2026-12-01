import type { RegisterData } from '../export/register';
import { fillInSplit } from '../export/fillin';
import { t, tn } from '../i18n';
import { openRegister, tab } from './nav';

/** One line on Σήμερα (owner only): how many register records still lack a value the inspector asks for AND the owner can type in (a gap that needs the agronomist or a source is counted in the register only, tp-3). It is not there when the count is 0; a tap opens «Αρχείο ψεκασμών», where each value is typed. Nothing is filled in here. */
export function TodayRegister({ data }: { data: RegisterData }) {
  const n = fillInSplit(data).fixable.length;
  if (n === 0) return null;
  return (
    <button type="button" class="muted today-register" data-testid="today-register" data-fab-yield onClick={() => { openRegister.value = true; tab.value = 'more'; }}>
      {t('today.register', { screen: t('register.title'), count: tn('register.fillcount', n) })}
    </button>
  );
}
