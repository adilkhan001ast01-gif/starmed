import { build } from 'vite';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';

const outDir = 'dist/pages';
// Public API URL only. Never pass database credentials or the staff key to Vite.
process.env.VITE_API_URL ??= 'https://starmed-ecru.vercel.app';
await build({ base: '/starmed/', mode: 'pages', build: { outDir } });

// Pages serves static files. Give each CRM route a working direct URL on refresh.
const routes = ['crm', 'crm/dashboard', 'crm/requests', 'crm/patients', 'crm/api-clients',
  'crm/schedule', 'crm/tasks', 'crm/reports', 'crm/settings'];
for (const route of routes) {
  const folder = outDir + '/' + route;
  await mkdir(folder, { recursive: true });
  await copyFile(outDir + '/index.html', folder + '/index.html');
}
await writeFile(outDir + '/.nojekyll', '');
