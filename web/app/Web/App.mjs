// @ts-check
/** @namespace Mindstream_Web_App  @description DI-managed Mindstream module. */
export default class Mindstream_Web_App {
  /**
 * @param {object} deps
 * @param {Mindstream_Web_Component_Registry$} deps.registry
 * @param {Mindstream_Web_InterestScore$} deps.interestScore
 * @param {Mindstream_Shared_Api_ScoringVectors$} deps.scoringVectors
 */
constructor({ registry, interestScore, scoringVectors }) {
    /**
 * @returns {unknown}
 */
this.start = function () {
      interestScore.init({ dim: scoringVectors.getVectorDimensions() });
      registry.register();
    };
  }
}

export const __deps__ = Object.freeze({
  default: {
    registry: 'Mindstream_Web_Component_Registry$',
    interestScore: 'Mindstream_Web_InterestScore$',
    scoringVectors: 'Mindstream_Shared_Api_ScoringVectors$',
  },
});
