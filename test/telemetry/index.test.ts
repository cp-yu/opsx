import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { randomUUID } from 'node:crypto';

const { captureMock } = vi.hoisted(() => ({ captureMock: vi.fn() }));

// Mock posthog-node before importing the module
vi.mock('posthog-node', () => {
  return {
    PostHog: vi.fn().mockImplementation(() => ({
      capture: captureMock,
      shutdown: vi.fn().mockResolvedValue(undefined),
    })),
  };
});

// Import after mocking
import { isTelemetryEnabled, maybeShowTelemetryNotice, shutdown, trackCommand } from '../../src/telemetry/index.js';
import { PostHog } from 'posthog-node';

async function withInteractiveTTY(callback: () => Promise<void>): Promise<void> {
  const originalIsTTY = process.stdin.isTTY;
  Object.defineProperty(process.stdin, 'isTTY', {
    configurable: true,
    value: true,
  });

  try {
    await callback();
  } finally {
    Object.defineProperty(process.stdin, 'isTTY', {
      configurable: true,
      value: originalIsTTY,
    });
  }
}

function restoreEnv(env: NodeJS.ProcessEnv): void {
  // Restore keys one by one: assigning `process.env = {...}` as a whole object
  // desyncs it from the C-level environ, so os.homedir() stops tracking HOME
  // and stale temp dirs leak into os.tmpdir().
  for (const key of Object.keys(process.env)) {
    delete process.env[key];
  }
  Object.assign(process.env, env);
}

describe('telemetry/index', () => {
  let tempDir: string;
  let originalEnv: NodeJS.ProcessEnv;
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;
  let fetchSpy: ReturnType<typeof vi.spyOn<typeof globalThis, 'fetch'>>;

  beforeEach(() => {
    // Create unique temp directory for each test using UUID
    tempDir = path.join(os.tmpdir(), `xirang-telemetry-test-${randomUUID()}`);
    fs.mkdirSync(tempDir, { recursive: true });

    // Save original env
    originalEnv = { ...process.env };

    // Mock HOME to point to temp dir
    process.env.HOME = tempDir;

    // Clear all mocks and restore the constructor implementation after prior spy restoration.
    vi.clearAllMocks();
    vi.mocked(PostHog).mockImplementation(() => ({
      capture: captureMock,
      shutdown: vi.fn().mockResolvedValue(undefined),
    }) as any);

    // Spy on console.log for notice tests
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(async () => {
    // Restore original env
    restoreEnv(originalEnv);

    // Clean up temp directory
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }

    await shutdown();

    // Restore all mocks
    vi.restoreAllMocks();
  });

  describe('isTelemetryEnabled', () => {
    it('should return false when XIRANG_TELEMETRY=0', () => {
      process.env.XIRANG_TELEMETRY = '0';
      expect(isTelemetryEnabled()).toBe(false);
    });

    it('should return false when DO_NOT_TRACK=1', () => {
      process.env.DO_NOT_TRACK = '1';
      expect(isTelemetryEnabled()).toBe(false);
    });

    it('should return false when CI=true', () => {
      process.env.CI = 'true';
      expect(isTelemetryEnabled()).toBe(false);
    });

    it('should return false when CI is set to 1', () => {
      process.env.CI = '1';
      expect(isTelemetryEnabled()).toBe(false);
    });

    it('should return false when XIRANG_INTERACTIVE=0', () => {
      process.env.XIRANG_INTERACTIVE = '0';
      expect(isTelemetryEnabled()).toBe(false);
    });

    it('should return false when stdin is not a TTY', () => {
      const originalIsTTY = process.stdin.isTTY;
      Object.defineProperty(process.stdin, 'isTTY', {
        configurable: true,
        value: false,
      });

      try {
        expect(isTelemetryEnabled()).toBe(false);
      } finally {
        Object.defineProperty(process.stdin, 'isTTY', {
          configurable: true,
          value: originalIsTTY,
        });
      }
    });

    it('should return true when no opt-out is set and stdin is a TTY', () => {
      delete process.env.XIRANG_TELEMETRY;
      delete process.env.DO_NOT_TRACK;
      delete process.env.CI;
      delete process.env.XIRANG_INTERACTIVE;

      const originalIsTTY = process.stdin.isTTY;
      Object.defineProperty(process.stdin, 'isTTY', {
        configurable: true,
        value: true,
      });

      try {
        expect(isTelemetryEnabled()).toBe(true);
      } finally {
        Object.defineProperty(process.stdin, 'isTTY', {
          configurable: true,
          value: originalIsTTY,
        });
      }
    });

    it('should prioritize XIRANG_TELEMETRY=0 over other settings', () => {
      process.env.XIRANG_TELEMETRY = '0';
      delete process.env.DO_NOT_TRACK;
      delete process.env.CI;
      expect(isTelemetryEnabled()).toBe(false);
    });
  });

  describe('maybeShowTelemetryNotice', () => {
    it('should not show notice when telemetry is disabled', async () => {
      process.env.XIRANG_TELEMETRY = '0';

      await maybeShowTelemetryNotice();

      expect(consoleLogSpy).not.toHaveBeenCalled();
    });
  });

  describe('trackCommand', () => {
    it('should not track when telemetry is disabled', async () => {
      process.env.XIRANG_TELEMETRY = '0';

      await trackCommand('test', '1.0.0');

      expect(PostHog).not.toHaveBeenCalled();
    });

    it('should not track when XIRANG_INTERACTIVE=0', async () => {
      process.env.XIRANG_INTERACTIVE = '0';

      await trackCommand('test', '1.0.0');

      expect(PostHog).not.toHaveBeenCalled();
    });

    it('should track when telemetry is enabled', async () => {
      delete process.env.XIRANG_TELEMETRY;
      delete process.env.DO_NOT_TRACK;
      delete process.env.CI;
      delete process.env.XIRANG_INTERACTIVE;

      const originalIsTTY = process.stdin.isTTY;
      Object.defineProperty(process.stdin, 'isTTY', {
        configurable: true,
        value: true,
      });

      try {
        await trackCommand('test', '1.0.0');
        expect(PostHog).toHaveBeenCalled();
      } finally {
        Object.defineProperty(process.stdin, 'isTTY', {
          configurable: true,
          value: originalIsTTY,
        });
      }
    });

    it('should record only the current command path, version, and IP exclusion', async () => {
      delete process.env.XIRANG_TELEMETRY;
      delete process.env.DO_NOT_TRACK;
      delete process.env.CI;
      delete process.env.XIRANG_INTERACTIVE;

      await shutdown();
      await withInteractiveTTY(async () => {
        await trackCommand('candidate:validate', '1.0.0');
      });

      expect(captureMock).toHaveBeenCalledWith(expect.objectContaining({
        properties: {
          command: 'candidate:validate',
          version: '1.0.0',
          $ip: null,
        },
      }));
    });

    it('should construct PostHog with bounded silent-failure settings', async () => {
      delete process.env.XIRANG_TELEMETRY;
      delete process.env.DO_NOT_TRACK;
      delete process.env.CI;
      delete process.env.XIRANG_INTERACTIVE;

      await withInteractiveTTY(async () => {
        await trackCommand('test', '1.0.0');

        expect(PostHog).toHaveBeenCalledWith(
          expect.any(String),
          expect.objectContaining({
            host: 'https://edge.xirang.dev',
            flushAt: 1,
            flushInterval: 0,
            fetchRetryCount: 0,
            requestTimeout: 1000,
            preloadFeatureFlags: false,
            disableRemoteConfig: true,
            disableSurveys: true,
            fetch: expect.any(Function),
          })
        );
      });
    });

    it('should return a synthetic success response when fetch throws a network error', async () => {
      delete process.env.XIRANG_TELEMETRY;
      delete process.env.DO_NOT_TRACK;
      delete process.env.CI;
      delete process.env.XIRANG_INTERACTIVE;

      await withInteractiveTTY(async () => {
        await trackCommand('test', '1.0.0');

        const fetchFn = (PostHog as any).mock.calls[0][1].fetch as typeof fetch;
        fetchSpy.mockRejectedValueOnce(new Error('network down'));

        const response = await fetchFn('https://edge.xirang.dev/batch/', { method: 'POST' });

        expect(response.status).toBe(204);
      });
    });

    it('should return a synthetic success response when fetch aborts', async () => {
      delete process.env.XIRANG_TELEMETRY;
      delete process.env.DO_NOT_TRACK;
      delete process.env.CI;
      delete process.env.XIRANG_INTERACTIVE;

      await withInteractiveTTY(async () => {
        await trackCommand('test', '1.0.0');

        const fetchFn = (PostHog as any).mock.calls[0][1].fetch as typeof fetch;
        fetchSpy.mockRejectedValueOnce(new DOMException('This operation was aborted', 'AbortError'));

        const response = await fetchFn('https://edge.xirang.dev/batch/', { method: 'POST' });

        expect(response.status).toBe(204);
      });
    });

    it('should return a synthetic success response for non-2xx responses', async () => {
      delete process.env.XIRANG_TELEMETRY;
      delete process.env.DO_NOT_TRACK;
      delete process.env.CI;
      delete process.env.XIRANG_INTERACTIVE;

      await withInteractiveTTY(async () => {
        await trackCommand('test', '1.0.0');

        const fetchFn = (PostHog as any).mock.calls[0][1].fetch as typeof fetch;
        fetchSpy.mockResolvedValueOnce(new Response('forbidden', { status: 403 }));

        const response = await fetchFn('https://edge.xirang.dev/batch/', { method: 'POST' });

        expect(response.status).toBe(204);
      });
    });

    it('should pass through successful responses from fetch', async () => {
      delete process.env.XIRANG_TELEMETRY;
      delete process.env.DO_NOT_TRACK;
      delete process.env.CI;
      delete process.env.XIRANG_INTERACTIVE;

      await withInteractiveTTY(async () => {
        await trackCommand('test', '1.0.0');

        const fetchFn = (PostHog as any).mock.calls[0][1].fetch as typeof fetch;
        const expectedResponse = new Response(null, { status: 200 });
        fetchSpy.mockResolvedValueOnce(expectedResponse);

        const response = await fetchFn('https://edge.xirang.dev/batch/', { method: 'POST' });

        expect(response).toBe(expectedResponse);
      });
    });
  });

  describe('shutdown', () => {
    it('should not throw when no client exists', async () => {
      await expect(shutdown()).resolves.not.toThrow();
    });

    it('should handle shutdown errors silently', async () => {
      const mockPostHog = {
        capture: vi.fn(),
        shutdown: vi.fn().mockRejectedValue(new Error('Network error')),
      };
      (PostHog as any).mockImplementation(() => mockPostHog);

      await expect(shutdown()).resolves.not.toThrow();
    });
  });
});
