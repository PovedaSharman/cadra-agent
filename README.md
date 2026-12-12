<p align="center">
  <img src="assets/logo.svg" alt="Cadra" width="96" />
</p>

# Cadra CLI

Schedule, publish and analyse your social media posts in [Cadra](https://cadrasocial.com) from the terminal, a script, or an AI agent (Claude Code, Codex, Cursor, OpenClaw and others).

Commands work against the channels you've connected in your Cadra workspace: create and schedule posts, upload media, list and delete posts, and read analytics.

---

## Install as a skill (for AI agents)

```bash
npx skills add PovedaSharman/cadra-agent
```

This adds the `cadra` skill, which teaches your agent how to drive the `cadra` CLI. Install the CLI too (below) and give the agent your API key.

---

## Installation

```bash
npm install -g cadra-cli
# or
pnpm install -g cadra-cli
```

Needs Node.js 18 or newer.

---

## Authentication

You need a Cadra API key. In Cadra, go to **Settings > Public API** and copy your key.

### Option 1: Save your key (recommended)

```bash
# Paste the key when asked (it is not shown on screen)
cadra auth:login

# Or pass it directly
cadra auth:login --key <your-api-key>

# Check current auth status (verifies the key is still valid)
cadra auth:status

# Remove the saved key
cadra auth:logout
```

The key is saved in `~/.cadra/credentials.json`, readable only by you.

### Option 2: Environment variable

Best for CI and scripts:

```bash
export CADRA_API_KEY=your_api_key_here
```

### Self-hosted or local Cadra

```bash
export CADRA_API_URL=https://your-cadra-host/api
# or
cadra auth:login --url https://your-cadra-host/api
```

> **Note:** `CADRA_API_KEY` takes priority over a saved key when both are present.

---

## Commands

### Discovery & Settings

**List all connected integrations**
```bash
cadra integrations:list
cadra integrations:list --group "customer-id"
```

Returns integration IDs, provider names, and metadata. Use `--group` to return only the channels assigned to a specific group (customer).

**List all groups (customers)**
```bash
cadra integrations:groups
```

Returns all groups (customers) for your organization as `{id, name}`. Use a group's `id` with `integrations:list --group` to filter channels.

**Get integration settings schema**
```bash
cadra integrations:settings <integration-id>
```

Returns character limits, required settings, and available tools for fetching dynamic data.

**Trigger integration tools**
```bash
cadra integrations:trigger <integration-id> <method-name>
cadra integrations:trigger <integration-id> <method-name> -d '{"key":"value"}'
```

Fetch dynamic data like Reddit flairs, YouTube playlists, LinkedIn companies, etc.

**Examples:**
```bash
# Get Reddit flairs
cadra integrations:trigger reddit-123 getFlairs -d '{"subreddit":"programming"}'

# Get YouTube playlists
cadra integrations:trigger youtube-456 getPlaylists

# Get LinkedIn companies
cadra integrations:trigger linkedin-789 getCompanies

# Find a LinkedIn company page to tag, by its exact vanity name
cadra integrations:trigger linkedin-789 mention -d '{"query":"microsoft"}'
```

---

### Creating Posts

**Simple scheduled post**
```bash
cadra posts:create -c "Content" -s "2024-12-31T12:00:00Z" -i "integration-id"
```

**Draft post**
```bash
cadra posts:create -c "Content" -s "2024-12-31T12:00:00Z" -t draft -i "integration-id"
```

**Post with media**
```bash
cadra posts:create -c "Content" -m "img1.jpg,img2.jpg" -s "2024-12-31T12:00:00Z" -i "integration-id"
```

**Post with comments** (each comment can have its own media)
```bash
cadra posts:create \
  -c "Main post" -m "main.jpg" \
  -c "First comment" -m "comment1.jpg" \
  -c "Second comment" -m "comment2.jpg,comment3.jpg" \
  -s "2024-12-31T12:00:00Z" \
  -i "integration-id"
```

**Multi-platform post**
```bash
cadra posts:create -c "Content" -s "2024-12-31T12:00:00Z" -i "twitter-id,linkedin-id,facebook-id"
```

**Platform-specific settings**
```bash
cadra posts:create \
  -c "Content" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"subreddit":[{"value":{"subreddit":"programming","title":"Post Title","type":"text"}}]}' \
  -i "reddit-id"
```

**Complex post from JSON file**
```bash
cadra posts:create --json post.json
```

**Options:**
- `-c, --content` - Post/comment content (use multiple times for posts with comments)
- `-s, --date` - Schedule date in ISO 8601 format (REQUIRED)
- `-t, --type` - Post type: "schedule" or "draft" (default: "schedule")
- `-m, --media` - Comma-separated media URLs for corresponding `-c`
- `-i, --integrations` - Comma-separated integration IDs (required)
- `-d, --delay` - Delay between comments in minutes (default: 0)
- `--settings` - Platform-specific settings as JSON string
- `-j, --json` - Path to JSON file with full post structure
- `--shortLink` - Use short links (default: true)

---

### Managing Posts

**List posts**
```bash
cadra posts:list
cadra posts:list --startDate "2024-01-01T00:00:00Z" --endDate "2024-12-31T23:59:59Z"
cadra posts:list --customer "customer-id"
```

Defaults to last 30 days to next 30 days if dates not specified. Each returned post includes its current `settings` (returned as a JSON string — `JSON.parse` it). The intended workflow is `posts:list` (read current settings) → `posts:settings` (patch them).

**Delete post**
```bash
cadra posts:delete <post-id>
```

**Change post status (draft ↔ schedule)**
```bash
cadra posts:status <post-id> --status draft
cadra posts:status <post-id> --status schedule
```

Move a scheduled post back to a draft, or promote a draft into the publishing queue. Switching to `draft` also terminates any workflow that's already running for the post, so it won't publish. Switching to `schedule` queues the post for publishing at its stored date.

**Update a post's provider-specific settings**
```bash
cadra posts:settings <post-id> --settings '{"content_posting_method":"DIRECT_POST"}'
cadra posts:settings <post-id> --settings '{"subreddit":[{"value":{"subreddit":"/r/selfhosted","title":"My title","type":"self","is_flair_required":true}}]}'
```

Patches a post's settings server-side. The backend **merges** the object — only the keys you pass change, everything else is preserved — so pass a partial object, not the full settings blob. Only **DRAFT/QUEUE** (unpublished) posts can be updated; published posts are rejected. Pass the **main post id**, not a comment id. Do **not** include `__type` — the backend adds it automatically from the integration.

---

### Analytics

**Get platform analytics**
```bash
cadra analytics:platform <integration-id>
cadra analytics:platform <integration-id> -d 30
```

Returns metrics like followers, impressions, and engagement over time for a specific integration/channel. The `-d` flag specifies the number of days to look back (default: 7).

**Get post analytics**
```bash
cadra analytics:post <post-id>
cadra analytics:post <post-id> -d 30
```

Returns metrics like likes, comments, shares, and impressions for a specific published post.

**⚠️ If `analytics:post` returns `{"missing": true}`**, the post was published but the platform didn't return a usable post ID. You must resolve this before analytics will work:

```bash
# 1. List available content from the provider
cadra posts:missing <post-id>

# 2. Connect the correct content to the post
cadra posts:connect <post-id> --release-id "7321456789012345678"

# 3. Analytics will now work
cadra analytics:post <post-id>
```

---

### Connecting Missing Posts

Some platforms (e.g. TikTok) don't return a post ID immediately after publishing. The post's `releaseId` is set to `"missing"` and analytics won't work until resolved.

**List available content from the provider**
```bash
cadra posts:missing <post-id>
```

Returns an array of `{id, url}` items representing recent content from the provider. Returns an empty array if the provider doesn't support this feature.

**Connect a post to its published content**
```bash
cadra posts:connect <post-id> --release-id "<content-id>"
```

---

### Media Upload

**Upload file and get URL**
```bash
cadra upload <file-path>
```

**⚠️ IMPORTANT: Upload Files Before Posting**

You **must** upload media files to Cadra before using them in posts. Many platforms (especially TikTok, Instagram, and YouTube) require verified/trusted URLs and will reject external links.

**Workflow:**
1. Upload your file using `cadra upload`
2. Extract the returned URL
3. Use that URL in your post's `-m` parameter

**Supported formats:**
- **Images:** PNG, JPG, JPEG, GIF
- **Videos:** MP4

**Example:**
```bash
# 1. Upload the file first
RESULT=$(cadra upload video.mp4)
PATH=$(echo "$RESULT" | jq -r '.path')

# 2. Use the Cadra URL in your post
cadra posts:create -c "Check out my video!" -s "2024-12-31T12:00:00Z" -m "$PATH" -i "tiktok-id"
```

**Reuse already uploaded media**

Files already in your media library do not need uploading again. List them (newest first, 18 per page) and reuse a file's `path`:
```bash
cadra media:list
cadra media:list -s banner    # filter by original file name (case-insensitive)
cadra media:list -p 2         # page number, starting at 1
```

Returns an object with `pages` (the total page count) and `results`, a list of files with `id`, `name`, `originalName`, `path` (the URL to reuse in a post) and `createdAt`.

**Why this is required:**
- **TikTok, Instagram, YouTube** only accept URLs from trusted domains
- **Security:** Platforms verify media sources to prevent abuse
- **Reliability:** Cadra ensures your media is always accessible

---

### Local MCP server (upload local files from an AI app)

Cadra's hosted connector runs in the cloud, so it can't read files on your computer. `cadra mcp` runs a small MCP server on your computer that can. Add it to an AI app that supports local MCP servers (Claude Desktop, Claude Code, Cursor, Codex, Gemini CLI…) next to the Cadra connector, and the AI can create a video, upload it and schedule it without you touching the file.

It adds one tool, `uploadLocalFile`: give it a file path (absolute, relative or `~/...`) and it uploads the file straight from disk to your Cadra media library, then returns the media `{ id, path }` to use when scheduling. The file never passes through the AI conversation. Uploads are limited to 2 GB.

**Setup** (most apps use this JSON shape for MCP servers):
```json
{
  "mcpServers": {
    "cadra-local": {
      "command": "npx",
      "args": ["-y", "cadra-cli", "mcp"],
      "env": { "CADRA_API_KEY": "your_api_key" }
    }
  }
}
```
- Claude Code: `claude mcp add cadra-local -e CADRA_API_KEY=your_api_key -- npx -y cadra-cli mcp`
- If you've already run `cadra auth:login`, you can leave out `env`: the saved key is used.
- Your API key is in Cadra under Settings.

**Example prompt:** "Upload ~/Videos/reel-01.mp4 to Cadra and schedule it on Instagram tomorrow at 6pm with a caption about it."

---

### Clipping

Turn a long YouTube video into short vertical clips with burned-in captions. The best parts are picked automatically and every clip is saved to your media library. Pass integrations to also get a **draft** post per clip on every channel (nothing is scheduled or published).

**Start a clipping**
```bash
cadra clipping:create "https://www.youtube.com/watch?v=VIDEO_ID"
cadra clipping:create "https://www.youtube.com/watch?v=VIDEO_ID" -n 3 -f crop -i "tiktok-id,instagram-id"
```

| Option | Alias | Description |
|--------|-------|-------------|
| `--integrations` | `-i` | Comma-separated integration IDs to create a draft post for every clip |
| `--clips` | `-n` | Maximum number of clips, 1-10 (default: 5) |
| `--fit` | `-f` | `blur` (default) keeps the whole picture over a blurred copy of itself, `crop` fills the clip and cuts the sides |

Returns `{"id": "<clipping-id>"}` right away — clipping takes several minutes.

**Check the status and get the clips**
```bash
cadra clipping:status <clipping-id>
```

The `status` moves through `analysing`, `transcribing` (only when the video has no usable captions), `picking` and `rendering`, and ends on `completed` or `failed`. When completed, every clip carries its `title`, `content`, hosted video `path` and `thumbnail`. When failed, `error` says why and the clipping minutes are given back.

**List clippings**
```bash
cadra clipping:list
cadra clipping:list --page 2
```

Clipping uses the clipping minutes of your subscription: one minute for every minute of the source video. Only one clipping runs at a time per account.

---

## Platform-Specific Features

### Reddit
```bash
# Get available flairs
cadra integrations:trigger reddit-id getFlairs -d '{"subreddit":"programming"}'

# Post with subreddit and flair
cadra posts:create \
  -c "Content" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"subreddit":[{"value":{"subreddit":"programming","title":"My Post","type":"text","is_flair_required":true,"flair":{"id":"flair-123","name":"Discussion"}}}]}' \
  -i "reddit-id"
```

### YouTube
```bash
# Get playlists
cadra integrations:trigger youtube-id getPlaylists

# Upload video FIRST (required!)
VIDEO=$(cadra upload video.mp4)
VIDEO_URL=$(echo "$VIDEO" | jq -r '.path')

# Post with uploaded video URL
cadra posts:create \
  -c "Video description" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"title":"Video Title","type":"public","tags":[{"value":"tech","label":"Tech"}],"playlistId":"playlist-id"}' \
  -m "$VIDEO_URL" \
  -i "youtube-id"
```

### TikTok
```bash
# Upload video FIRST (TikTok only accepts verified URLs!)
VIDEO=$(cadra upload video.mp4)
VIDEO_URL=$(echo "$VIDEO" | jq -r '.path')

# Post with uploaded video URL
cadra posts:create \
  -c "Video caption #fyp" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"privacy_level":"PUBLIC_TO_EVERYONE","duet":true,"stitch":true,"content_posting_method":"DIRECT_POST"}' \
  -m "$VIDEO_URL" \
  -i "tiktok-id"
```

### LinkedIn
```bash
# Get companies you can post to
cadra integrations:trigger linkedin-id getCompanies

# Post as company
cadra posts:create \
  -c "Company announcement" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"companyId":"company-123"}' \
  -i "linkedin-id"
```

### X (Twitter)
```bash
# Create thread
cadra posts:create \
  -c "Thread 1/3 🧵" \
  -c "Thread 2/3" \
  -c "Thread 3/3" \
  -s "2024-12-31T12:00:00Z" \
  -d 2000 \
  -i "twitter-id"

# With reply settings
cadra posts:create \
  -c "Tweet content" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"who_can_reply_post":"everyone"}' \
  -i "twitter-id"
```

### Instagram
```bash
# Upload image FIRST (Instagram requires verified URLs!)
IMAGE=$(cadra upload image.jpg)
IMAGE_URL=$(echo "$IMAGE" | jq -r '.path')

# Regular post
cadra posts:create \
  -c "Caption #hashtag" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"post_type":"post"}' \
  -m "$IMAGE_URL" \
  -i "instagram-id"

# Story (upload first)
STORY=$(cadra upload story.jpg)
STORY_URL=$(echo "$STORY" | jq -r '.path')

cadra posts:create \
  -c "" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"post_type":"story"}' \
  -m "$STORY_URL" \
  -i "instagram-id"
```

Run `cadra integrations:settings <id>` to see the full settings for any channel.


---

## Features for AI Agents

### Discovery Workflow
The CLI enables dynamic discovery of integration capabilities:

1. **List integrations** - Get available social media accounts
2. **Get settings** - Retrieve character limits, required fields, and available tools
3. **Trigger tools** - Fetch dynamic data (flairs, playlists, boards, etc.)
4. **Create posts** - Use discovered data in posts
5. **Analyze** - Get post analytics; if `{"missing": true}` is returned, resolve with `posts:missing` + `posts:connect`

This allows AI agents to adapt to different platforms without hardcoded knowledge.

### JSON Mode
For complex posts with multiple platforms and settings:

```bash
cadra posts:create --json complex-post.json
```

JSON structure:
```json
{
  "integrations": ["twitter-123", "linkedin-456"],
  "posts": [
    {
      "provider": "twitter",
      "post": [
        {
          "content": "Tweet version",
          "image": ["twitter-image.jpg"]
        }
      ]
    },
    {
      "provider": "linkedin",
      "post": [
        {
          "content": "LinkedIn version with more context...",
          "image": ["linkedin-image.jpg"]
        }
      ],
      "settings": {
        "__type": "linkedin",
        "companyId": "company-123"
      }
    }
  ]
}
```

### All Output is JSON
Every command outputs JSON for easy parsing:

```bash
INTEGRATIONS=$(cadra integrations:list | jq -r '.')
REDDIT_ID=$(echo "$INTEGRATIONS" | jq -r '.[] | select(.identifier=="reddit") | .id')
```

### Threading Support
Comments are automatically converted to threads/replies based on platform:
- **Twitter/X**: Thread of tweets
- **Reddit**: Comment replies
- **LinkedIn**: Comment on post
- **Instagram**: First comment

```bash
cadra posts:create \
  -c "Main post" \
  -c "Comment 1" \
  -c "Comment 2" \
  -i "integration-id"
```

---

## Common Workflows

### Reddit Post with Flair
```bash
#!/bin/bash
REDDIT_ID=$(cadra integrations:list | jq -r '.[] | select(.identifier=="reddit") | .id')
FLAIRS=$(cadra integrations:trigger "$REDDIT_ID" getFlairs -d '{"subreddit":"programming"}')
FLAIR_ID=$(echo "$FLAIRS" | jq -r '.output[0].id')

cadra posts:create \
  -c "My post content" \
  -s "2024-12-31T12:00:00Z" \
  --settings "{\"subreddit\":[{\"value\":{\"subreddit\":\"programming\",\"title\":\"Post Title\",\"type\":\"text\",\"is_flair_required\":true,\"flair\":{\"id\":\"$FLAIR_ID\",\"name\":\"Discussion\"}}}]}" \
  -i "$REDDIT_ID"
```

### YouTube Video Upload
```bash
#!/bin/bash
VIDEO=$(cadra upload video.mp4)
VIDEO_PATH=$(echo "$VIDEO" | jq -r '.path')

cadra posts:create \
  -c "Video description..." \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"title":"My Video","type":"public","tags":[{"value":"tech","label":"Tech"}]}' \
  -m "$VIDEO_PATH" \
  -i "youtube-id"
```

### Multi-Platform Campaign
```bash
#!/bin/bash
cadra posts:create \
  -c "Same content everywhere" \
  -s "2024-12-31T12:00:00Z" \
  -m "image.jpg" \
  -i "twitter-id,linkedin-id,facebook-id"
```

### Batch Scheduling
```bash
#!/bin/bash
DATES=("2024-02-14T09:00:00Z" "2024-02-15T09:00:00Z" "2024-02-16T09:00:00Z")
CONTENT=("Monday motivation 💪" "Tuesday tips 💡" "Wednesday wisdom 🧠")

for i in "${!DATES[@]}"; do
  cadra posts:create \
    -c "${CONTENT[$i]}" \
    -s "${DATES[$i]}" \
    -i "twitter-id"
done
```

---

## Documentation

**For AI Agents:**
- **[SKILL.md](./SKILL.md)** - Complete skill reference with patterns and examples

**Command reference:**
- **[examples/COMMAND_LINE_GUIDE.md](./examples/COMMAND_LINE_GUIDE.md)** - Complete command syntax reference

**Examples:**
- **[examples/EXAMPLES.md](./examples/EXAMPLES.md)** - Comprehensive examples
- **[examples/](./examples/)** - Ready-to-use scripts and JSON files

---

## API Endpoints

The CLI interacts with these Cadra API endpoints:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/public/v1/posts` | POST | Create a post |
| `/public/v1/posts` | GET | List posts |
| `/public/v1/posts/:id` | DELETE | Delete a post |
| `/public/v1/posts/:id/settings` | PUT | Update a post's provider settings (merged; unpublished only) |
| `/public/v1/posts/:id/missing` | GET | Get missing content from provider |
| `/public/v1/posts/:id/release-id` | PUT | Update release ID for a post |
| `/public/v1/integrations` | GET | List integrations (optional `?group=` filter) |
| `/public/v1/groups` | GET | List groups (customers) |
| `/public/v1/integration-settings/:id` | GET | Get integration settings |
| `/public/v1/integration-trigger/:id` | POST | Trigger integration tool |
| `/public/v1/analytics/:integration` | GET | Get platform analytics |
| `/public/v1/analytics/post/:postId` | GET | Get post analytics |
| `/public/v1/upload` | POST | Upload media |
| `/public/v1/media` | GET | List uploaded media (optional `?page=`, `?search=`) |
| `/public/v1/clipping` | POST | Start clipping a YouTube video |
| `/public/v1/clipping` | GET | List clippings (optional `?page=`) |
| `/public/v1/clipping/:id` | GET | Get a clipping and its clips |

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `CADRA_API_KEY` | No* | - | Your Cadra API key |
| `CADRA_API_URL` | No | `https://app.cadrasocial.com/api` | Custom API endpoint (self-hosted or local Cadra) |

*Either a saved key (via `cadra auth:login`) or `CADRA_API_KEY` is required.

---

## Error Handling

The CLI provides clear error messages with exit codes:

- **Exit code 0**: Success
- **Exit code 1**: Error occurred

**Common errors:**

| Error | Solution |
|-------|----------|
| `Not authenticated` | Run `cadra auth:login` or set `CADRA_API_KEY` |
| `Integration not found` | Run `integrations:list` to get valid IDs |
| `startDate/endDate required` | Use ISO 8601 format: `"2024-12-31T12:00:00Z"` |
| `Invalid settings` | Check `integrations:settings` for required fields |
| `Tool not found` | Check available tools in `integrations:settings` output |
| `Upload failed` | Verify file exists and format is supported |
| `analytics:post` returns `{"missing": true}` | Run `posts:missing <id>` then `posts:connect <id> --release-id "<rid>"` |

---

## Development

### Project Structure

```
src/
├── index.ts              # CLI entry point with yargs
├── api.ts                # CadraAPI client class
├── config.ts             # Configuration (saved key or env var)
└── commands/
    ├── auth.ts           # API key login/logout/status
    ├── posts.ts          # Post management commands
    ├── integrations.ts   # Integration commands
    ├── analytics.ts      # Analytics commands
    └── upload.ts         # Media upload command
examples/                 # Example scripts and JSON files
package.json
tsconfig.json
tsup.config.ts            # Build configuration
README.md                 # This file
SKILL.md                  # AI agent reference
```

### Scripts

```bash
pnpm run dev       # Watch mode for development
pnpm run build     # Build the CLI
pnpm run start     # Run the built CLI
```

### Building

The CLI uses `tsup` for bundling:

```bash
pnpm run build
```

Output in `dist/`:
- `index.js` - Bundled executable with shebang
- `index.js.map` - Source map

---

## Quick Reference

```bash
# Authentication
cadra auth:login --key <api-key>                              # Save your API key
cadra auth:status                                             # Check auth
cadra auth:logout                                             # Remove credentials
export CADRA_API_KEY=your_key                                 # Or use API key

# Discovery
cadra integrations:list                           # List integrations
cadra integrations:list --group "<group-id>"      # List integrations in a group
cadra integrations:groups                         # List groups (customers)
cadra integrations:settings <id>                  # Get settings
cadra integrations:trigger <id> <method> -d '{}'  # Fetch data

# Posting (date is required)
cadra posts:create -c "text" -s "2024-12-31T12:00:00Z" -i "id"                    # Simple
cadra posts:create -c "text" -s "2024-12-31T12:00:00Z" -t draft -i "id"          # Draft
cadra posts:create -c "text" -m "img.jpg" -s "2024-12-31T12:00:00Z" -i "id"      # With media
cadra posts:create -c "main" -c "comment" -s "2024-12-31T12:00:00Z" -i "id"      # With comment
cadra posts:create -c "text" -s "2024-12-31T12:00:00Z" --settings '{}' -i "id"   # Platform-specific
cadra posts:create --json file.json                                               # Complex

# Management
cadra posts:list                                  # List posts
cadra posts:delete <id>                          # Delete post
cadra posts:status <id> --status draft           # Move to draft (stops workflow)
cadra posts:status <id> --status schedule        # Queue draft for publishing
cadra posts:settings <id> --settings '{}'        # Patch a post's settings (merged; DRAFT/QUEUE only)
cadra upload <file>                              # Upload media
cadra media:list -s <name>                       # Find already uploaded media to reuse

# Analytics
cadra analytics:platform <id>                    # Platform analytics (7 days)
cadra analytics:platform <id> -d 30             # Platform analytics (30 days)
cadra analytics:post <id>                        # Post analytics (7 days)
cadra analytics:post <id> -d 30                 # Post analytics (30 days)
# If analytics:post returns {"missing": true}, resolve it:
cadra posts:missing <id>                         # List provider content
cadra posts:connect <id> --release-id "<rid>"    # Connect content to post

# Help
cadra --help                                     # Show help
cadra posts:create --help                        # Command help
```

---

## License

AGPL-3.0. The Cadra CLI is based on the open-source [Postiz CLI](https://github.com/gitroomhq/postiz-agent) by Nevo David. See [NOTICE](./NOTICE) for what was changed.

---

## Links

- **Website:** [cadrasocial.com](https://cadrasocial.com)
- **App:** [app.cadrasocial.com](https://app.cadrasocial.com)
- **GitHub:** [PovedaSharman/cadra-agent](https://github.com/PovedaSharman/cadra-agent)
- **Issues:** [Report bugs](https://github.com/PovedaSharman/cadra-agent/issues)

---

## Supported Platforms

28+ platforms including:

| Platform | Integration Tools | Settings |
|----------|------------------|----------|
| Twitter/X | getLists, getCommunities | who_can_reply_post |
| LinkedIn | getCompanies | companyId, carousel |
| Reddit | getFlairs, searchSubreddits | subreddit, title, flair |
| YouTube | getPlaylists, getCategories | title, type, tags, playlistId |
| TikTok | - | content_posting_method, privacy_level, comment, brand toggles, duet/stitch/video_made_with_ai (video only), autoAddMusic (photo only) |
| Instagram | - | post_type (post/story) |
| Facebook | getPages | - |
| Pinterest | getBoards, getBoardSections | - |
| Discord | getChannels | - |
| Slack | getChannels | - |
| And 18+ more... | | |

Run `cadra integrations:settings <id>` to see the full settings for any channel.

