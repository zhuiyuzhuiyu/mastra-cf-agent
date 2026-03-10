# mastra-cf-agent

A lightweight **Mastra + DeepSeek** chat app deployed on **Cloudflare Workers**.

## Features

- GET `/` returns a simple web chat page
- POST `/` accepts JSON `{ "message": "..." }`
- Uses `@mastra/core` Agent with `@ai-sdk/deepseek`
- Optimized deployment with `wrangler --minify`

## Quick Start

```bash
npm install
npx wrangler login
npm run secret:set
npm run deploy:dry
npm run deploy
```

## Local Dev

```bash
npm run dev
```

## API Example

```bash
curl -X POST "https://<your-worker>.workers.dev" \
  -H "content-type: application/json" \
  -d '{"message":"你好"}'
```
