import AuthenticationTokenManager from '../../../../Applications/security/AuthenticationTokenManager.js';
import AuthenticationError from '../../../../Commons/exceptions/AuthenticationError.js';

const authMiddleware = (container) => async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Missing authentication');
    }

    const token = authHeader.slice(7).trim();

    const authenticationTokenManager = container.getInstance(AuthenticationTokenManager.name);
    await authenticationTokenManager.verifyAccessToken(token);
    const { id, username } = await authenticationTokenManager.decodePayload(token);

    req.auth = { id, username };
    return next();
  } catch (error) {
    return next(error);
  }
};

export default authMiddleware;
