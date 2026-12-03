/**
 * IA availability service (PLN-BUG-0131).
 *
 * Asks the getIaStatus Cloud Function once per page whether AI can be used on
 * this instance. AI actions (improve with AI, generate acceptance criteria...)
 * must be disabled when it is not available, instead of failing on click or save.
 */
import { functions, httpsCallable } from '../../firebase-config.js';

export const IA_UNAVAILABLE_MESSAGE = 'La IA no está configurada en esta instancia';

/**
 * Tooltip for an AI action button: its own label, or why it is disabled.
 * @param {boolean} available - whether AI can be used
 * @param {string} label - tooltip when AI is available
 * @returns {string}
 */
export function iaActionTitle(available, label) {
  return available ? label : IA_UNAVAILABLE_MESSAGE;
}

class IaAvailabilityService {
  constructor() {
    this.reset();
  }

  /** @returns {boolean} last known answer; false until the server answers. */
  isAvailable() {
    return this.available;
  }

  /**
   * @returns {Promise<boolean>} true only when the server reports AI as available.
   * If the server cannot be asked (e.g. an instance without the function), AI is
   * treated as unavailable and the reason is logged.
   */
  ensureInitialized() {
    this._initPromise ??= httpsCallable(functions, 'getIaStatus')({})
      .then((response) => response?.data?.available === true)
      .catch((error) => {
        console.warn('[IA] Could not get AI status, AI actions stay disabled:', error?.message);
        return false;
      })
      .then((available) => {
        this.available = available;
        return available;
      });
    return this._initPromise;
  }

  /** Forget the cached answer (tests). */
  reset() {
    this.available = false;
    this._initPromise = null;
  }
}

export const iaAvailabilityService = new IaAvailabilityService();
