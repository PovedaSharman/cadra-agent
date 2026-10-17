// Modified for Cadra, October 2026 (see NOTICE)
import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, chmodSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import { createInterface } from 'readline';
import fetch from 'node-fetch';

const CREDENTIALS_DIR = join(homedir(), '.cadra');
const CREDENTIALS_FILE = join(CREDENTIALS_DIR, 'credentials.json');

export const DEFAULT_API_URL = 'https://app.cadrasocial.com/api';
const API_KEYS_PAGE = 'https://app.cadrasocial.com/settings';

interface StoredCredentials {
  apiKey: string;
  apiUrl: string;
}

export function loadCredentials(): StoredCredentials | null {
  try {
    if (!existsSync(CREDENTIALS_FILE)) return null;
    const data = JSON.parse(readFileSync(CREDENTIALS_FILE, 'utf-8'));
    if (!data.apiKey) return null;
    return { apiKey: data.apiKey, apiUrl: data.apiUrl || DEFAULT_API_URL };
  } catch {
    return null;
  }
}

function saveCredentials(credentials: StoredCredentials): void {
  if (!existsSync(CREDENTIALS_DIR)) {
    mkdirSync(CREDENTIALS_DIR, { recursive: true, mode: 0o700 });
  }
  writeFileSync(CREDENTIALS_FILE, JSON.stringify(credentials, null, 2), { encoding: 'utf-8', mode: 0o600 });
  // Ensure permissions even if file already existed
  chmodSync(CREDENTIALS_FILE, 0o600);
}

function deleteCredentials(): void {
  if (existsSync(CREDENTIALS_FILE)) {
    unlinkSync(CREDENTIALS_FILE);
  }
}

// Reads the key without echoing it to the terminal
function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const output = rl as any;
    const write = output._writeToOutput;
    output._writeToOutput = (text: string) => {
      if (text.includes(question)) write.call(rl, text);
    };
    rl.question(question, (answer) => {
      output._writeToOutput = write;
      rl.close();
      process.stdout.write('\n');
      resolve(answer.trim());
    });
  });
}

// Checks a key against the API, returns the number of connected channels
async function verify(apiKey: string, apiUrl: string) {
  const response = await fetch(`${apiUrl}/public/v1/integrations`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: apiKey,
    },
  });

  if (response.ok) {
    const integrations = (await response.json()) as any[];
    return { ok: true as const, channels: integrations.length };
  }

  return { ok: false as const, status: response.status, error: await response.text() };
}

export async function authLogin(argv: any) {
  const apiUrl = String(argv.url || process.env.CADRA_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

  let apiKey = argv.key ? String(argv.key).trim() : '';
  if (!apiKey) {
    if (!process.stdin.isTTY) {
      console.error('❌ No API key given. Run: cadra auth:login --key <your-api-key>');
      process.exit(1);
    }
    console.log(`\nFind your API key in Cadra: ${API_KEYS_PAGE} > Public API\n`);
    apiKey = await askHidden('Paste your Cadra API key: ');
  }

  if (!apiKey) {
    console.error('❌ No API key entered.');
    process.exit(1);
  }

  console.log('🔄 Checking the key...');
  try {
    const result = await verify(apiKey, apiUrl);
    if (!result.ok) {
      if (result.status === 401 || result.status === 403) {
        console.error('❌ That API key was not accepted. Copy it again from Settings > Public API.');
      } else {
        console.error(`❌ Could not check the key (HTTP ${result.status}): ${result.error}`);
      }
      process.exit(1);
    }

    saveCredentials({ apiKey, apiUrl });
    console.log(`✅ Logged in. ${result.channels} channel(s) connected.`);
    console.log(`📁 Saved to ${CREDENTIALS_FILE}`);
  } catch (error: any) {
    console.error(`❌ Could not reach ${apiUrl}: ${error.message}`);
    process.exit(1);
  }
}

export async function authLogout() {
  const creds = loadCredentials();
  if (!creds) {
    console.log('ℹ️  No stored credentials found.');
    return;
  }

  deleteCredentials();
  console.log('✅ Credentials removed.');
}

export async function authStatus() {
  const envKey = process.env.CADRA_API_KEY;
  const creds = loadCredentials();

  let apiKey: string;
  let apiUrl: string;

  if (envKey) {
    console.log('🔑 Authentication: CADRA_API_KEY environment variable');
    apiKey = envKey;
    apiUrl = (process.env.CADRA_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');
  } else if (creds) {
    console.log('🔑 Authentication: saved key (cadra auth:login)');
    console.log(`📁 Credentials file: ${CREDENTIALS_FILE}`);
    apiKey = creds.apiKey;
    apiUrl = (process.env.CADRA_API_URL || creds.apiUrl).replace(/\/+$/, '');
  } else {
    console.log('❌ Not logged in.');
    console.log('\nOptions:');
    console.log('  1. cadra auth:login');
    console.log('  2. export CADRA_API_KEY=your_api_key');
    return;
  }

  console.log(`📡 API URL: ${apiUrl}`);
  console.log(`🔑 Key: ${apiKey.substring(0, 4)}...`);

  console.log('\n🔄 Checking the key...');
  try {
    const result = await verify(apiKey, apiUrl);
    if (result.ok) {
      console.log(`✅ Key is valid. ${result.channels} channel(s) connected.`);
    } else if (result.status === 401 || result.status === 403) {
      console.log('❌ The key is not valid any more. Run: cadra auth:login');
    } else {
      console.log(`⚠️  Could not check the key (HTTP ${result.status}): ${result.error}`);
    }
  } catch (error: any) {
    console.log(`⚠️  Could not reach the API: ${error.message}`);
  }
}
