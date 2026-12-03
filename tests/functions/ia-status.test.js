/**
 * PLN-BUG-0131: the client asks getIaStatus whether AI can be used, so it can
 * disable AI actions instead of letting them fail. The answer never exposes the key.
 */
import { describe, it, expect } from 'vitest';

const { handleGetIaStatus } = require('../../functions/handlers/ia-status.js');

const signedIn = { auth: { uid: 'u1' } };

describe('handleGetIaStatus', () => {
  it('should reject anonymous callers', () => {
    expect(() => handleGetIaStatus({}, { iaEnabled: true, apiKey: 'sk-real' }))
      .toThrow(/iniciar sesión/);
  });

  it('should report AI available when it is enabled and has a key', () => {
    expect(handleGetIaStatus(signedIn, { iaEnabled: true, apiKey: 'sk-real' })).toEqual({ available: true });
  });

  it('should report AI unavailable when it is disabled globally', () => {
    expect(handleGetIaStatus(signedIn, { iaEnabled: false, apiKey: 'sk-real' })).toEqual({ available: false });
  });

  it('should report AI unavailable when there is no key', () => {
    expect(handleGetIaStatus(signedIn, { iaEnabled: true, apiKey: '' })).toEqual({ available: false });
    expect(handleGetIaStatus(signedIn, { iaEnabled: true, apiKey: '   ' })).toEqual({ available: false });
    expect(handleGetIaStatus(signedIn, { iaEnabled: true, apiKey: undefined })).toEqual({ available: false });
  });

  it('should never return the key', () => {
    const result = handleGetIaStatus(signedIn, { iaEnabled: true, apiKey: 'sk-secret' });
    expect(JSON.stringify(result)).not.toContain('sk-secret');
  });
});
