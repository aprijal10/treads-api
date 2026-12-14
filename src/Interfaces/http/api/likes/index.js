import authMiddleware from '../middlewares/authMiddleware.js';
import LikesHandler from './handler.js';
import createLikesRouter from './routes.js';

export default (container) => {
  const likesHandler = new LikesHandler(container);
  const authenticate = authMiddleware(container);
  return createLikesRouter(likesHandler, authenticate);
};
