import DetailComment from '../../Domains/comments/entities/DetailComment.js';
import DetailReply from '../../Domains/replies/entities/DetailReply.js';
import DetailThread from '../../Domains/threads/entities/DetailThread.js';

class GetThreadDetailUseCase {
  constructor({
    threadRepository, commentRepository, replyRepository, likeRepository,
  }) {
    this._threadRepository = threadRepository;
    this._commentRepository = commentRepository;
    this._replyRepository = replyRepository;
    this._likeRepository = likeRepository;
  }

  async execute(threadId) {
    const thread = await this._threadRepository.getThreadById(threadId);
    const comments = await this._commentRepository.getCommentsByThreadId(threadId);
    const replies = await this._replyRepository.getRepliesByThreadId(threadId);
    const likeCounts = await this._likeRepository.getLikeCountByThreadId(threadId);

    const likeCountMap = new Map(
      likeCounts.map((item) => [item.commentId, item.likeCount]),
    );

    const formattedComments = comments.map((comment) => {
      const commentReplies = replies
        .filter((reply) => reply.commentId === comment.id)
        .map((reply) => new DetailReply({
          id: reply.id,
          content: reply.content,
          date: reply.date,
          username: reply.username,
          isDelete: reply.isDelete,
        }));

      return new DetailComment({
        id: comment.id,
        username: comment.username,
        date: comment.date,
        content: comment.content,
        isDelete: comment.isDelete,
        likeCount: likeCountMap.get(comment.id) ?? 0,
        replies: commentReplies,
      });
    });

    return new DetailThread({
      id: thread.id,
      title: thread.title,
      body: thread.body,
      date: thread.date,
      username: thread.username,
      comments: formattedComments,
    });
  }
}

export default GetThreadDetailUseCase;
