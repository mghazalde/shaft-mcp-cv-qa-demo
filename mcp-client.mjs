// Minimal MCP stdio client for shaft-mcp (newline-delimited JSON-RPC).
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const SERVER_DIR = new URL('./server/', import.meta.url).pathname;
const logStream = fs.createWriteStream('/tmp/shaft-mcp-server.stderr.log', { flags: 'a' });

const javaHome=process.env.JAVA_HOME || process.env.HOME + '/opt/jdk25';
const env = {
  HOME: process.env.HOME,
  PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "1",
  PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS: "1",
  JAVA_HOME: javaHome,
  PATH: javaHome + '/bin:' + process.env.PATH,
  SHAFT_MCP_WORKSPACE_ROOT: new URL('./project/', import.meta.url).pathname,
};

const child = spawn(javaHome + '/bin/java',
  ['-Xmx700m', '-Dfile.encoding=UTF-8', '-cp', 'lib/*', 'com.shaft.mcp.ShaftMcpApplication'],
  { cwd: SERVER_DIR, env, stdio: ['pipe', 'pipe', 'pipe'] });

child.stderr.pipe(logStream);
let buf = '';
const pending = new Map();
let nextId = 1;
const notifications = [];
child.stdout.on('data', d => {
  buf += d.toString('utf8');
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
    if (!line) continue;
    let msg; try { msg = JSON.parse(line); } catch { continue; }
    if (msg.id !== undefined && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    else notifications.push(msg);
  }
});
child.on('exit', c => { console.error('[server exited]', c); for (const [, r] of pending) r({ error: { message: 'server exited ' + c } }); pending.clear(); });

function rpc(method, params, timeoutMs = 120000) {
  const id = nextId++;
  const req = { jsonrpc: '2.0', id, method, params };
  child.stdin.write(JSON.stringify(req) + '\n');
  return new Promise(resolve => {
    pending.set(id, resolve);
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); resolve({ error: { message: 'timeout' } }); } }, timeoutMs).unref();
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function start() {
  // wait until server responds to initialize
  for (let attempt = 0; attempt < 1; attempt++) {
    const res = await rpc('initialize', {
      protocolVersion: '2025-03-26',
      capabilities: {},
      clientInfo: { name: 'cv-website-qa', version: '1.0.0' },
    }, 15000);
    if (!res.error) {
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
      return res.result;
    }
    await sleep(3000);
  }
  throw new Error('server did not initialize');
}
export const callTool = (name, args, t) => rpc('tools/call', { name, arguments: args }, t);
export const listTools = () => rpc('tools/list', {});
export const shutdown = () => { try { child.kill('SIGTERM'); } catch {} };
