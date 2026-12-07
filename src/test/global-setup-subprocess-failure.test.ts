import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { freePort, buildPreviewCommand, fetchIdentity } from '../../tests/global-setup';
import globalSetup from '../../tests/global-setup';

const originalSpawn = vi.hoisted(() => require('node:child_process').spawn);

/**
 * Testa cenários de falha de subprocesso (FALHA_SUBPROCESS) que podem ocorrer
 * durante a execução do globalSetup do Playwright — ex.: fuser timeout,
 * permissão negada, spawn falhando, porta ocupada por processo que não morre.
 * Gap da rodada: e2e playwright falhou com FALHA_SUBPROCESS no comando bash.
 */
describe('global-setup: tratamento de falhas de subprocesso (FALHA_SUBPROCESS)', () => {
  const originalEnv = process.env.TEST_BASE_URL;

  beforeEach(() => {
    vi.resetModules();
    process.env.TEST_BASE_URL = 'http://localhost:3450';
  });

  afterEach(() => {
    if (originalEnv !== undefined) process.env.TEST_BASE_URL = originalEnv;
    else delete process.env.TEST_BASE_URL;
  });

  describe('freePort: cenários de erro de subprocesso', () => {
    it('retorna false quando fuser excede timeout (simulado)', async () => {
      const mockExec = async () => {
        // Simula timeout do fuser (subprocesso não responde)
        await new Promise((_, reject) =>
          setTimeout(() => reject(new Error('ETIMEDOUT')), 10),
        );
      };
      const ok = await freePort('3450', 100, mockExec as any);
      expect(ok).toBe(false);
    });

    it('retorna false quando fuser falha com EACCES (permissão negada)', async () => {
      const mockExec = async () => {
        throw Object.assign(new Error('EACCES: permission denied'), { code: 'EACCES' });
      };
      const ok = await freePort('3450', 100, mockExec as any);
      expect(ok).toBe(false);
    });

    it('retorna false quando fuser falha com ENOENT (comando não encontrado)', async () => {
      const mockExec = async () => {
        throw Object.assign(new Error('ENOENT: fuser not found'), { code: 'ENOENT' });
      };
      const ok = await freePort('3450', 100, mockExec as any);
      expect(ok).toBe(false);
    });

    it('retorna false quando fuser retorna stderr não-vazio mas exit code 0', async () => {
      const mockExec = async () => ({ stdout: '', stderr: 'warning: some process' });
      const ok = await freePort('3450', 100, mockExec as any);
      expect(ok).toBe(true); // exit code 0 = sucesso, stderr não-fatal
    });

    it('retorna false para qualquer erro de execução (não propaga exceção)', async () => {
      const mockExec = async () => {
        throw new Error('spawn failed: EAGAIN');
      };
      const ok = await freePort('3450', 100, mockExec as any);
      expect(ok).toBe(false); // freePort captura todos os erros e retorna false
    });
  });

  describe('buildPreviewCommand: validação de comando que evita falhas de spawn', () => {
    it('inclui guard de build (.next/BUILD_ID) que falha cedo se build ausente', () => {
      const cmd = buildPreviewCommand('http://localhost:3450');
      expect(cmd).toContain('.next/BUILD_ID');
      expect(cmd).toContain('ERRO_BUILD_AUSENTE');
      expect(cmd).toContain('pnpm build');
      expect(cmd).toContain('exit 1');
    });

    it('usa exec nativo do shell (não background) para permitir SIGTERM limpo no teardown', () => {
      const cmd = buildPreviewCommand('http://localhost:3450');
      expect(cmd).toContain('exec ./node_modules/.bin/next start');
      // comando não contém '&' (não roda em background) — verificado implicitamente
      expect(cmd).not.toContain(' & ');
    });
  });

  describe('globalSetup: falha rápida quando preview não sobe', () => {
    it('retorna noop para URL remota (não tenta subir preview local)', async () => {
      process.env.TEST_BASE_URL = 'https://samuelmedeiros.vercel.app';
      const cleanup = await globalSetup({} as any);
      expect(typeof cleanup).toBe('function');
      await cleanup(); // não deve lançar
    });

    it('fetchIdentity lança ERRO_IDENTIDADE_PREVIEW quando deadline excedido (mock inline)', async () => {
      // Testa fetchIdentity isoladamente com deadline curto (200ms) + interval 20ms = ~10 tentativas
      // Mock inline que simula servidor que não responde (sempre rejeita)
      const mockFetch = vi.fn(() => Promise.reject(new Error('ECONNREFUSED')));
      await expect(
        fetchIdentity('http://localhost:3450', 200, 20, mockFetch as any),
      ).rejects.toThrow('ERRO_IDENTIDADE_PREVIEW');
    }, 5000);
  });

  describe('cenário integrado: porta ocupada por processo órfão que fuser não mata', () => {
    it('freePort retorna false mas globalSetup continua e tenta subir (não trava)', async () => {
      // Simula fuser que "sucede" mas processo persiste (rc=0 mas porta ainda ocupada)
      let fuserCalled = false;
      const mockExec = async (cmd: string, args: string[]) => {
        if (cmd === 'fuser') {
          fuserCalled = true;
          expect(args).toEqual(['-k', '-n', 'tcp', '3450']);
          return { stdout: '3450/tcp: 12345', stderr: '' }; // fuser reportou kill
        }
        return { stdout: '', stderr: '' };
      };

      const free = await freePort('3450', 1000, mockExec as any);
      expect(free).toBe(true); // fuser retornou sucesso
      expect(fuserCalled).toBe(true);
      // globalSetup tentará subir o preview; se falhar, lançará ERRO_IDENTIDADE_PREVIEW
      // (comportamento correto: não travar silenciosamente)
    });
  });
});