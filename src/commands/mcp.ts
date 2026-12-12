// Cadra local MCP server, December 2026 (see NOTICE)
//
// `cadra mcp` runs a small MCP server over stdio on the user's own computer.
// Cadra's hosted connector runs in the cloud and can't read local files, so
// this server gives an AI app (Claude Desktop, Claude Code, Cursor, Codex,
// Gemini CLI...) a tool that uploads a file from this computer straight to the
// Cadra media library. The file goes from disk to Cadra; it never passes
// through the AI model. The AI then schedules the post with the returned media
// using the Cadra connector (or `cadra posts:create`).
//
// stdout carries the MCP protocol, so nothing here may print to it: errors
// go back to the AI as tool results and diagnostics go to stderr.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { readFileSync, statSync } from 'fs';
import { basename, isAbsolute, resolve } from 'path';
import { homedir } from 'os';
import { CadraAPI, CadraConfig } from '../api';
import { loadCredentials, DEFAULT_API_URL } from './auth';

// app.cadrasocial.com accepts uploads up to 2 GB
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024;

// Same lookup as getConfig(), but returns null instead of exiting the
// process, so a missing login is reported to the AI rather than killing the
// server
function resolveConfig(): CadraConfig | null {
  const apiUrl = process.env.CADRA_API_URL;
  if (process.env.CADRA_API_KEY) {
    return {
      apiKey: process.env.CADRA_API_KEY,
      apiUrl: (apiUrl || DEFAULT_API_URL).replace(/\/+$/, ''),
    };
  }
  const creds = loadCredentials();
  if (creds) {
    return {
      apiKey: creds.apiKey,
      apiUrl: (apiUrl || creds.apiUrl).replace(/\/+$/, ''),
    };
  }
  return null;
}

function expandPath(path: string): string {
  const trimmed = path.trim();
  const withHome =
    trimmed === '~' || trimmed.startsWith('~/')
      ? homedir() + trimmed.slice(1)
      : trimmed;
  return isAbsolute(withHome) ? withHome : resolve(process.cwd(), withHome);
}

function errorResult(message: string) {
  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
  };
}

export async function startMcpServer() {
  const server = new McpServer({
    name: 'cadra-local',
    version: '1.1.0',
  });

  server.registerTool(
    'uploadLocalFile',
    {
      title: 'Upload Local File to Cadra',
      description: `Upload an image or video from this computer to the Cadra media library.
Use this when the media for a post is a file on this computer (for example a video you just created or saved locally). Pass the file's path; the file is sent straight from disk to Cadra, nothing is passed through the conversation.
Returns the uploaded media { id, path }. Use them as the post's media when scheduling with the Cadra connector (or cadra posts:create), so the post passes Cadra's upload-domain check.
For media that is already on a public URL, use the Cadra connector's uploadFromUrlTool instead.`,
      inputSchema: {
        path: z
          .string()
          .min(1)
          .describe(
            'Path of the file on this computer: absolute (/Users/me/Videos/reel.mp4), relative to the current folder, or starting with ~/'
          ),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ path }) => {
      const config = resolveConfig();
      if (!config) {
        return errorResult(
          'Not logged in to Cadra. Set CADRA_API_KEY in this MCP server\'s environment (API key from https://app.cadrasocial.com/settings), or run "cadra auth:login" once in a terminal.'
        );
      }

      const filePath = expandPath(path);
      let size: number;
      try {
        const stats = statSync(filePath);
        if (!stats.isFile()) {
          return errorResult(`Not a file: ${filePath}`);
        }
        size = stats.size;
      } catch {
        return errorResult(`File not found: ${filePath}`);
      }
      if (size === 0) {
        return errorResult(`The file is empty: ${filePath}`);
      }
      if (size > MAX_UPLOAD_BYTES) {
        return errorResult(
          `The file is ${(size / 1024 / 1024 / 1024).toFixed(2)} GB; Cadra accepts uploads up to 2 GB: ${filePath}`
        );
      }

      try {
        const api = new CadraAPI(config);
        const result = await api.upload(readFileSync(filePath), basename(filePath));
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
        };
      } catch (error: any) {
        return errorResult(`Upload to Cadra failed: ${error?.message || error}`);
      }
    }
  );

  await server.connect(new StdioServerTransport());
  console.error('Cadra local MCP server running (stdio)');
}
