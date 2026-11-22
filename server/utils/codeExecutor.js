const { spawn } = require('child_process');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const TIMEOUT_MS = 5000; // 5-second strict infinite loop kill timeout
const MAX_OUTPUT_BYTES = 1024 * 100; // 100 KB max buffer limit to prevent memory bloat

/**
 * Kill process safely across OS platforms
 */
function killProcessTree(childProcess) {
  if (!childProcess || childProcess.killed) return;
  try {
    childProcess.kill('SIGKILL');
  } catch (e) {
    try {
      childProcess.kill();
    } catch (_) {}
  }
}

/**
 * Execute a single process command with stdin, timeout, and output buffering
 */
function runProcess({ command, args, cwd, stdin = '', timeout = TIMEOUT_MS }) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let isFinished = false;

    const child = spawn(command, args, {
      cwd,
      shell: false,
      windowsHide: true
    });

    const timer = setTimeout(() => {
      timedOut = true;
      killProcessTree(child);
    }, timeout);

    // Pipe stdin if provided
    try {
      if (stdin) {
        child.stdin.write(stdin);
      }
      child.stdin.end();
    } catch (err) {
      // Ignore stdin write errors if process closed early
    }

    child.stdout.on('data', (data) => {
      if (stdout.length < MAX_OUTPUT_BYTES) {
        stdout += data.toString();
      }
    });

    child.stderr.on('data', (data) => {
      if (stderr.length < MAX_OUTPUT_BYTES) {
        stderr += data.toString();
      }
    });

    child.on('error', (err) => {
      if (isFinished) return;
      isFinished = true;
      clearTimeout(timer);

      let msg = err.message;
      if (err.code === 'ENOENT') {
        msg = `Compiler / Interpreter '${command}' not found on server host. Ensure it is installed and added to PATH.`;
      }

      resolve({
        stdout,
        stderr: stderr ? `${stderr}\n${msg}` : msg,
        exitCode: 1,
        timedOut: false
      });
    });

    child.on('close', (code) => {
      if (isFinished) return;
      isFinished = true;
      clearTimeout(timer);

      if (timedOut) {
        resolve({
          stdout,
          stderr: (stderr ? `${stderr}\n` : '') + 'Execution Timed Out: Terminated after exceeding 5-second limit.',
          exitCode: 124,
          timedOut: true
        });
      } else {
        resolve({
          stdout,
          stderr,
          exitCode: code === null ? 1 : code,
          timedOut: false
        });
      }
    });
  });
}

/**
 * Main code execution function
 * @param {Object} options
 * @param {string} options.language 'python' | 'java' | 'c' | 'cpp'
 * @param {string} options.code Source code to compile/execute
 * @param {string} options.stdin Standard input stream data
 * @returns {Promise<Object>} Execution result { stdout, stderr, exitCode, executionTime, timedOut }
 */
async function executeCode({ language, code, stdin = '' }) {
  const normalizedLang = (language || 'python').toLowerCase();
  const tempDirId = `synthex-exec-${crypto.randomBytes(8).toString('hex')}`;
  const tempDir = path.join(os.tmpdir(), tempDirId);

  const startTime = Date.now();

  try {
    // 1. Create isolated temporary working directory in os.tmpdir()
    await fs.mkdir(tempDir, { recursive: true });

    let runResult = null;

    switch (normalizedLang) {
      case 'python': {
        const filePath = path.join(tempDir, 'script.py');
        await fs.writeFile(filePath, code, 'utf-8');

        // Python execution command
        const pyCmd = process.platform === 'win32' ? 'python' : 'python3';
        runResult = await runProcess({
          command: pyCmd,
          args: ['-u', 'script.py'], // -u for unbuffered stdout/stderr
          cwd: tempDir,
          stdin
        });
        break;
      }

      case 'java': {
        // Extract public class name or default to Main
        const classMatch = code.match(/public\s+class\s+([A-Za-z0-9_]+)/);
        const className = classMatch ? classMatch[1] : 'Main';
        const sourcePath = path.join(tempDir, `${className}.java`);
        await fs.writeFile(sourcePath, code, 'utf-8');

        // Step 1: Compile with javac
        const compileResult = await runProcess({
          command: 'javac',
          args: [`${className}.java`],
          cwd: tempDir,
          timeout: TIMEOUT_MS
        });

        if (compileResult.exitCode !== 0) {
          runResult = {
            stdout: compileResult.stdout,
            stderr: `[Compilation Error]\n${compileResult.stderr}`,
            exitCode: compileResult.exitCode,
            timedOut: false
          };
          break;
        }

        // Step 2: Execute compiled bytecode with java
        runResult = await runProcess({
          command: 'java',
          args: [className],
          cwd: tempDir,
          stdin,
          timeout: TIMEOUT_MS
        });
        break;
      }

      case 'c': {
        const sourcePath = path.join(tempDir, 'program.c');
        const binaryName = process.platform === 'win32' ? 'program.exe' : './program.out';
        await fs.writeFile(sourcePath, code, 'utf-8');

        // Step 1: Compile with gcc
        const compileResult = await runProcess({
          command: 'gcc',
          args: ['program.c', '-o', process.platform === 'win32' ? 'program.exe' : 'program.out'],
          cwd: tempDir,
          timeout: TIMEOUT_MS
        });

        if (compileResult.exitCode !== 0) {
          runResult = {
            stdout: compileResult.stdout,
            stderr: `[Compilation Error]\n${compileResult.stderr}`,
            exitCode: compileResult.exitCode,
            timedOut: false
          };
          break;
        }

        // Step 2: Run executable
        runResult = await runProcess({
          command: binaryName,
          args: [],
          cwd: tempDir,
          stdin,
          timeout: TIMEOUT_MS
        });
        break;
      }

      case 'cpp': {
        const sourcePath = path.join(tempDir, 'program.cpp');
        const binaryName = process.platform === 'win32' ? 'program.exe' : './program.out';
        await fs.writeFile(sourcePath, code, 'utf-8');

        // Step 1: Compile with g++
        const compileResult = await runProcess({
          command: 'g++',
          args: ['program.cpp', '-o', process.platform === 'win32' ? 'program.exe' : 'program.out'],
          cwd: tempDir,
          timeout: TIMEOUT_MS
        });

        if (compileResult.exitCode !== 0) {
          runResult = {
            stdout: compileResult.stdout,
            stderr: `[Compilation Error]\n${compileResult.stderr}`,
            exitCode: compileResult.exitCode,
            timedOut: false
          };
          break;
        }

        // Step 2: Run executable
        runResult = await runProcess({
          command: binaryName,
          args: [],
          cwd: tempDir,
          stdin,
          timeout: TIMEOUT_MS
        });
        break;
      }

      default:
        runResult = {
          stdout: '',
          stderr: `Unsupported language for local execution: '${language}'`,
          exitCode: 1,
          timedOut: false
        };
    }

    const durationSeconds = ((Date.now() - startTime) / 1000).toFixed(2);

    return {
      stdout: runResult.stdout || '',
      stderr: runResult.stderr || '',
      exitCode: runResult.exitCode,
      executionTime: `${durationSeconds}s`,
      timedOut: runResult.timedOut || false
    };
  } catch (error) {
    const durationSeconds = ((Date.now() - startTime) / 1000).toFixed(2);
    return {
      stdout: '',
      stderr: `Runtime Execution Exception: ${error.message}`,
      exitCode: 1,
      executionTime: `${durationSeconds}s`,
      timedOut: false
    };
  } finally {
    // 3. Enforce cleanup of temporary execution directory and all generated binaries
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch (cleanupErr) {
      console.warn(`[Cleanup Warning] Could not remove ${tempDir}:`, cleanupErr.message);
    }
  }
}

module.exports = {
  executeCode,
  TIMEOUT_MS
};
