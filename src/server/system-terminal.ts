import { spawn } from 'child_process';
import { TerminalRequest } from '../agents/terminal-opener';

const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Abre una ventana de terminal del sistema que ejecuta la petición (login, logout, etc.). */
export function openSystemTerminal(req: TerminalRequest): void {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const [key, value] of Object.entries(req.env ?? {})) {
    if (!ENV_NAME.test(key)) continue;
    if (value === undefined) delete env[key];
    else env[key] = value;
  }

  const cwd = req.cwd;
  const line = req.shellPath
    ? `"${req.shellPath}"${req.command ? ` ${req.command}` : ''}`
    : req.command ?? '';

  try {
    if (process.platform === 'win32') {
      // `start` abre una consola nueva; `cmd /k` la deja abierta tras el comando.
      const title = req.name.replace(/["&|<>^%]/g, '');
      spawn('cmd.exe', ['/c', 'start', `"${title}"`, 'cmd.exe', '/k', line], {
        env, cwd, detached: true, stdio: 'ignore', windowsHide: false, windowsVerbatimArguments: true
      }).unref();
    } else if (process.platform === 'darwin') {
      const script = line.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      spawn('osascript', ['-e', `tell application "Terminal" to do script "${script}"`, '-e', 'tell application "Terminal" to activate'], {
        env, cwd, detached: true, stdio: 'ignore'
      }).unref();
    } else {
      spawn('x-terminal-emulator', ['-e', 'sh', '-c', `${line}; exec sh`], {
        env, cwd, detached: true, stdio: 'ignore'
      }).unref();
    }
  } catch (error) {
    console.error(`[Terminal] No se pudo abrir "${req.name}":`, error);
  }
}
