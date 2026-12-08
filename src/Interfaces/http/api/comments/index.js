import authMiddleware from '../middlewares/authMiddleware.js';
import CommentsHandler from './handler.js';
import createCommentsRouter from './routes.js';

export default (container) => {
  const commentsHandler = new CommentsHandler(container);
  const authenticate = authMiddleware(container);
  return createCommentsRouter(commentsHandler, authenticate);
};
