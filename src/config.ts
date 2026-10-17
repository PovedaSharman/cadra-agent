// Modified for Cadra, October 2026 (see NOTICE)
import { CadraConfig } from './api';
import { loadCredentials, DEFAULT_API_URL } from './commands/auth';

export function getConfig(): CadraConfig {
  // An environment variable wins, so scripts and CI can override a saved login
  const envKey = process.env.CADRA_API_KEY;
  if (envKey) {
    return {
      apiKey: envKey,
      apiUrl: (process.env.CADRA_API_URL || DEFAULT_API_URL).replace(/\/+$/, ''),
    };
  }

  const creds = loadCredentials();
  if (creds) {
    return {
      apiKey: creds.apiKey,
      apiUrl: (process.env.CADRA_API_URL || creds.apiUrl).replace(/\/+$/, ''),
    };
  }

  console.error('❌ Error: Not logged in.');
  console.error('Options:');
  console.error('  1. cadra auth:login');
  console.error('  2. export CADRA_API_KEY=your_api_key');
  process.exit(1);
}
