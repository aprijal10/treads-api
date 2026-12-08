import express from 'express';

const createRepliesRouter = (handler, authenticate) => {
  const router = express.Router();

  router.post('/:threadId/comments/:commentId/replies', authenticate, handler.postReplyHandler);
  router.delete('/:threadId/comments/:commentId/replies/:replyId', authenticate, handler.deleteReplyHandler);

  return router;
};

export default createRepliesRouter;
