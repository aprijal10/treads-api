import authMiddleware from '../middlewares/authMiddleware.js';
import RepliesHandler from './handler.js';
import createRepliesRouter from './routes.js';

export default (container) => {
  const repliesHandler = new RepliesHandler(container);
  const authenticate = authMiddleware(container);
  return createRepliesRouter(repliesHandler, authenticate);
};
