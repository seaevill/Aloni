import type { RegisterData } from '../export/register';
import { fillInRecords } from '../export/fillin';
import { t, tn } from '../i18n';
import { openRegister, tab } from './nav';

/** One line on Σήμερα (owner only): how many register records still lack a value the inspector asks for. It is not there when the count is 0; a tap opens «Αρχείο ψεκασμών», where each value is typed. Nothing is filled in here. */
export function TodayRegister({ data }: { data: RegisterData }) {
  const n = fillInRecords(data).length;
  if (n === 0) return null;
  return (
    <button type="button" class="muted today-register" data-testid="today-register" onClick={() => { openRegister.value = true; tab.value = 'more'; }}>
      {t('today.register', { screen: t('register.title'), count: tn('register.fillcount', n) })}
    </button>
  );
}
