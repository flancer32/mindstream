// @ts-check
/**
 * @namespace Mindstream_Back_Web_Api_Identity
 * @description Handles /api/identity registration requests.
 */
export default class Mindstream_Back_Web_Api_Identity {
/**
 * @param {object} deps
 * @param {Mindstream_Back_Storage_Database$} deps.database
 * @param {Mindstream_Back_Logger$} deps.logger
 * @param {Mindstream_Shared_Api_Identity$} deps.identityContract
 * @param {TeqFw_Web_Back_Helper_Respond$} deps.respond
 */
constructor({
    database,
    logger,
    identityContract,
    respond,
  }) {
    const NAMESPACE = 'Mindstream_Back_Web_Api_Identity';

    /**
 * @param {unknown} err
 * @returns {unknown}
 */
/**
 * @param {unknown} err
 * @returns {unknown}
 */
const ensureError = function (err) {
      if (err instanceof Error) return err;
      return new Error(String(err));
    };

    /**
 * @param {unknown} req
 * @returns {unknown}
 */
/**
 * @param {unknown} req
 * @returns {unknown}
 */
const readBody = function (req) {
      return new Promise((resolve, reject) => {
        if (!req || typeof req.on !== 'function') {
          resolve('');
          return;
        }
        let raw = '';
        req.on('data', (chunk) => {
          if (chunk === undefined || chunk === null) return;
          raw += Buffer.isBuffer(chunk) ? chunk.toString('utf-8') : String(chunk);
        });
        req.on('end', () => resolve(raw));
        req.on('error', (err) => reject(err));
      });
    };

    /**
 * @param {unknown} identityId
 * @returns {Promise<unknown>}
 */
/**
 * @param {unknown} identityId
 * @returns {Promise<unknown>}
 */
const storeIdentity = async function (identityId) {
      const registeredAt = new Date().toISOString().replace(/\.(\d{3})Z$/, (_match, fraction) => `.${fraction}000Z`);
      const repository = await database.getBackend().get({ path: '/mindstream/identity' });
      try {
        await repository.create({ record: { identity_uuid: identityId, registered_at: registeredAt } });
      } catch (error) {
        if (error?.code !== 'CONFLICT') throw error;
      }
    };

    /**
 * @param {unknown} res
 * @returns {unknown}
 */
/**
 * @param {unknown} res
 * @returns {unknown}
 */
const respondNoContent = function (res) {
      if (respond?.code204_NoContent) {
        respond.code204_NoContent({ res });
        return;
      }
      if (!res?.writeHead || !res?.end) return;
      res.writeHead(204);
      res.end('');
    };

    const respondFailure = function (res, status) {
      if (!res?.writeHead || !res?.end) return;
      if (res.headersSent || res.writableEnded) return;
      res.writeHead(status);
      res.end('');
    };

    /**
 * @param {unknown} deps
 * @param {unknown} deps.req
 * @param {unknown} deps.res
 * @returns {Promise<unknown>}
 */
/**
 * @param {unknown} deps
 * @param {unknown} deps.req
 * @param {unknown} deps.res
 * @returns {Promise<unknown>}
 */
this.handle = async function ({ req, res }) {
      let registration;
      try {
        const raw = await readBody(req);
        try {
          registration = identityContract.createRegistration(JSON.parse(raw));
        } catch {
          respondFailure(res, 400);
          return true;
        }
        await storeIdentity(registration.identity);
      } catch (err) {
        const error = ensureError(err);
        if (logger?.exception) {
          logger.exception(NAMESPACE, error);
        }
        respondFailure(res, 500);
        return true;
      }
      respondNoContent(res);
      return true;
    };
  }
}

export const __deps__ = Object.freeze({
  default: Object.freeze({
    database: 'Mindstream_Back_Storage_Database$',
    logger: 'Mindstream_Back_Logger$',
    identityContract: 'Mindstream_Shared_Api_Identity$',
    respond: 'TeqFw_Web_Back_Helper_Respond$',
  }),
});
