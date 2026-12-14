import express from 'express';

const createLikesRouter = (handler, authenticate) => {
  const router = express.Router();

  router.put('/:threadId/comments/:commentId/likes', authenticate, handler.putCommentLikeHandler);

  return router;
};

export default createLikesRouter;
