import { t } from '../i18n';

// hata-93 (second audit S-07): the server closed this account's membership (an archived worker). A calm full screen: what happened, that nothing unsent is lost, who to ask. No button here deletes anything:
// wiping the phone's farm data is the owner's decision. The runner asks the server once per round, so a re-hire (a new invitation) brings the app back by itself.
export function NoAccess() {
  return (
    <main data-testid="no-access">
      <section class="card" role="alert">
        <h1>{t('access.title')}</h1>
        <p>{t('access.body')}</p>
        <p>{t('access.contact')}</p>
      </section>
    </main>
  );
}
