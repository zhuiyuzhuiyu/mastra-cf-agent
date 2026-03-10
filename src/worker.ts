import { createQaAgent } from './mastra/agents/qa-agent';

type Env = {
  DEEPSEEK_API_KEY?: string;
};

const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

function html(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
    },
  });
}

function chatPage(): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Mastra DeepSeek Chat</title>
  <style>
    :root {
      --bg: #f4f7fb;
      --card: #ffffff;
      --text: #1f2937;
      --muted: #6b7280;
      --primary: #0ea5e9;
      --border: #e5e7eb;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      font-family: "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif;
      color: var(--text);
      background: linear-gradient(180deg, #eef6ff 0%, var(--bg) 100%);
      display: grid;
      place-items: center;
      padding: 20px;
    }
    .app {
      width: min(900px, 100%);
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 14px;
      box-shadow: 0 12px 30px rgba(2, 6, 23, 0.08);
      overflow: hidden;
    }
    .head {
      padding: 16px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .title {
      font-size: 16px;
      font-weight: 700;
    }
    .tip {
      font-size: 12px;
      color: var(--muted);
    }
    .messages {
      height: 56vh;
      overflow: auto;
      padding: 16px;
      background: #fbfdff;
    }
    .msg {
      max-width: 80%;
      margin-bottom: 12px;
      padding: 10px 12px;
      border-radius: 12px;
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .user {
      margin-left: auto;
      background: #e0f2fe;
      border: 1px solid #bae6fd;
    }
    .bot {
      margin-right: auto;
      background: #ffffff;
      border: 1px solid var(--border);
    }
    .composer {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 10px;
      padding: 14px;
      border-top: 1px solid var(--border);
      background: #fff;
    }
    textarea {
      resize: vertical;
      min-height: 52px;
      max-height: 180px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid #cbd5e1;
      outline: none;
      font: inherit;
    }
    textarea:focus {
      border-color: #7dd3fc;
      box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
    }
    button {
      padding: 0 16px;
      border: 0;
      border-radius: 10px;
      background: var(--primary);
      color: #fff;
      font-weight: 700;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  </style>
</head>
<body>
  <main class="app">
    <header class="head">
      <div class="title">Mastra + DeepSeek Worker</div>
      <div class="tip">回车发送，Shift + 回车换行</div>
    </header>
    <section id="messages" class="messages"></section>
    <form id="form" class="composer">
      <textarea id="input" placeholder="输入你的问题..." required></textarea>
      <button id="send" type="submit">发送</button>
    </form>
  </main>
  <script>
    const form = document.getElementById('form');
    const input = document.getElementById('input');
    const send = document.getElementById('send');
    const messages = document.getElementById('messages');

    function push(role, text) {
      const el = document.createElement('div');
      el.className = 'msg ' + (role === 'user' ? 'user' : 'bot');
      el.textContent = text;
      messages.appendChild(el);
      messages.scrollTop = messages.scrollHeight;
    }

    push('bot', '你好，我已经在线。请直接提问。');

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        form.requestSubmit();
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const message = input.value.trim();
      if (!message) return;

      push('user', message);
      input.value = '';
      send.disabled = true;

      try {
        const res = await fetch(location.pathname, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ message })
        });
        const data = await res.json();
        if (!res.ok) {
          push('bot', '错误: ' + (data.error || '请求失败'));
          return;
        }
        push('bot', data.reply || '（无回复）');
      } catch (err) {
        push('bot', '网络错误: ' + (err?.message || String(err)));
      } finally {
        send.disabled = false;
        input.focus();
      }
    });
  </script>
</body>
</html>`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'GET') {
      return html(chatPage());
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    if (request.method !== 'POST') {
      return json({
        error: 'Use POST with JSON body: {"message":"..."}',
      }, 405);
    }

    if (!env.DEEPSEEK_API_KEY) {
      return json({ error: 'Missing DEEPSEEK_API_KEY binding' }, 500);
    }

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return json({ error: 'Invalid JSON body' }, 400);
    }

    const message = typeof (payload as { message?: unknown })?.message === 'string'
      ? ((payload as { message: string }).message ?? '').trim()
      : '';

    if (!message) {
      return json({ error: '`message` must be a non-empty string' }, 400);
    }

    try {
      const agent = createQaAgent(env.DEEPSEEK_API_KEY);
      const output = await agent.generate(message);
      return json({ reply: output.text });
    } catch (error) {
      return json({
        error: error instanceof Error ? error.message : 'Unexpected error',
      }, 500);
    }
  },
};
