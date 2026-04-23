import { WebhookClient } from '@webhook-engine/sdk';
import Conf from 'conf';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const config = new Conf({ 
  projectName: 'webhook-cli',
  cwd: path.join(__dirname, '../../')
});

export function getClient() {
  const apiKey = config.get('apiKey') as string;
  const baseUrl = process.env.API_URL || 'http://localhost:3000';

  if (!apiKey) {
    throw new Error('Not logged in. Run `webhook login <apiKey>` first.');
  }

  return new WebhookClient({
    baseUrl,
    apiKey,
  });
}

export const store = config;
