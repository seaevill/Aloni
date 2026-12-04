// PROBE (q-2l r2), never merged: the real config, but the app server is started by the job (so a loop of runs does not rebuild) and only the «app» project exists.
import base from './playwright.config';
export default { ...base, projects: base.projects?.filter((p) => p.name === 'app'), webServer: undefined };
