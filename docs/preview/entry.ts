import { installChromeStub } from './chrome-stub.ts';
import { seedSampleData } from './sample-data.ts';

const PAGES: Record<string, () => Promise<unknown>> = {
  dashboard: () => import('../../src/dashboard/main.ts'),
  popup: () => import('../../src/popup/main.ts'),
};

// The real page loads only after the stub and the sample data are in place, because it reads storage at start.
installChromeStub();
await seedSampleData();
const page = new URLSearchParams(location.search).get('page') ?? 'dashboard';
await PAGES[page]();
document.body.dataset.ready = 'true';
