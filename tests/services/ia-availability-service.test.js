/**
 * PLN-BUG-0131: AI actions are enabled only when the instance reports AI as available.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

const callable = vi.fn();
vi.mock('../../public/firebase-config.js', () => ({
  functions: {},
  httpsCallable: vi.fn(() => callable)
}));

const { iaAvailabilityService, iaActionTitle, IA_UNAVAILABLE_MESSAGE } =
  await import('../../public/js/services/ia-availability-service.js');

describe('iaAvailabilityService', () => {
  beforeEach(() => {
    callable.mockReset();
    iaAvailabilityService.reset();
  });

  it('should report AI unavailable until the server answers', () => {
    expect(iaAvailabilityService.isAvailable()).toBe(false);
  });

  it('should be available when getIaStatus reports AI available', async () => {
    callable.mockResolvedValue({ data: { available: true } });
    await expect(iaAvailabilityService.ensureInitialized()).resolves.toBe(true);
    expect(iaAvailabilityService.isAvailable()).toBe(true);
  });

  it('should be unavailable when getIaStatus reports AI unavailable', async () => {
    callable.mockResolvedValue({ data: { available: false } });
    await expect(iaAvailabilityService.ensureInitialized()).resolves.toBe(false);
  });

  it('should be unavailable and warn when getIaStatus cannot be reached', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    callable.mockRejectedValue(new Error('internal'));
    await expect(iaAvailabilityService.ensureInitialized()).resolves.toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('[IA]'), 'internal');
    warn.mockRestore();
  });

  it('should ask the server only once', async () => {
    callable.mockResolvedValue({ data: { available: true } });
    await Promise.all([iaAvailabilityService.ensureInitialized(), iaAvailabilityService.ensureInitialized()]);
    await iaAvailabilityService.ensureInitialized();
    expect(callable).toHaveBeenCalledTimes(1);
  });

  it('should explain why AI actions are disabled', () => {
    expect(IA_UNAVAILABLE_MESSAGE).toMatch(/IA no está configurada/);
    expect(iaActionTitle(false, 'Regenerar con IA')).toBe(IA_UNAVAILABLE_MESSAGE);
    expect(iaActionTitle(true, 'Regenerar con IA')).toBe('Regenerar con IA');
  });
});
