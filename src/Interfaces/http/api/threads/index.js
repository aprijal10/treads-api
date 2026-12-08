import authMiddleware from '../middlewares/authMiddleware.js';
import ThreadsHandler from './handler.js';
import createThreadsRouter from './routes.js';

export default (container) => {
  const threadsHandler = new ThreadsHandler(container);
  const authenticate = authMiddleware(container);
  return createThreadsRouter(threadsHandler, authenticate);
};
