import { spawn } from 'node:child_process';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = ['dev:frontend', 'dev:backend'].map((script) => spawn(npm, ['run', script], { stdio: 'inherit' }));
for (const child of children) child.on('exit', (code) => { if (code) process.exitCode = code; for (const other of children) if (other !== child && !other.killed) other.kill(); });
process.on('SIGINT', () => children.forEach((child) => child.kill('SIGINT')));
