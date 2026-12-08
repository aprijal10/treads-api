import express from 'express';

const createCommentsRouter = (handler, authenticate) => {
  const router = express.Router();

  router.post('/:threadId/comments', authenticate, handler.postCommentHandler);
  router.delete('/:threadId/comments/:commentId', authenticate, handler.deleteCommentHandler);

  return router;
};

export default createCommentsRouter;
