import request from 'supertest';
import AuthenticationsTableTestHelper from '../../../../tests/AuthenticationsTableTestHelper.js';
import CommentLikesTableTestHelper from '../../../../tests/CommentLikesTableTestHelper.js';
import CommentsTableTestHelper from '../../../../tests/CommentsTableTestHelper.js';
import ThreadsTableTestHelper from '../../../../tests/ThreadsTableTestHelper.js';
import UsersTableTestHelper from '../../../../tests/UsersTableTestHelper.js';
import container from '../../container.js';
import pool from '../../database/postgres/pool.js';
import createServer from '../createServer.js';

describe('/threads/:threadId/comments/:commentId/likes endpoint', () => {
  afterAll(async () => {
    await pool.end();
  });

  afterEach(async () => {
    await CommentLikesTableTestHelper.cleanTable();
    await CommentsTableTestHelper.cleanTable();
    await ThreadsTableTestHelper.cleanTable();
    await AuthenticationsTableTestHelper.cleanTable();
    await UsersTableTestHelper.cleanTable();
  });

  const registerAndLogin = async (app, {
    username = 'dicoding',
    password = 'secret',
    fullname = 'Dicoding Indonesia',
  } = {}) => {
    const userResponse = await request(app).post('/users').send({ username, password, fullname });
    const loginResponse = await request(app).post('/authentications').send({ username, password });
    return {
      userId: userResponse.body.data.addedUser.id,
      accessToken: loginResponse.body.data.accessToken,
    };
  };

  describe('when PUT /threads/:threadId/comments/:commentId/likes', () => {
    it('should response 401 when missing authentication', async () => {
      // Arrange
      const app = await createServer(container);

      // Action
      const response = await request(app)
        .put('/threads/thread-123/comments/comment-123/likes');

      // Assert
      expect(response.status).toEqual(401);
      expect(response.body.status).toEqual('fail');
      expect(response.body.message).toEqual('Missing authentication');
    });

    it('should response 404 when thread not found', async () => {
      // Arrange
      const app = await createServer(container);
      const { accessToken } = await registerAndLogin(app);

      // Action
      const response = await request(app)
        .put('/threads/xxxx/comments/comment-123/likes')
        .set('Authorization', `Bearer ${accessToken}`);

      // Assert
      expect(response.status).toEqual(404);
      expect(response.body.status).toEqual('fail');
      expect(response.body.message).toBeTruthy();
    });

    it('should response 404 when comment not found', async () => {
      // Arrange
      const app = await createServer(container);
      const { accessToken, userId } = await registerAndLogin(app);
      await ThreadsTableTestHelper.addThread({ id: 'thread-123', owner: userId });

      // Action
      const response = await request(app)
        .put('/threads/thread-123/comments/xxx/likes')
        .set('Authorization', `Bearer ${accessToken}`);

      // Assert
      expect(response.status).toEqual(404);
      expect(response.body.status).toEqual('fail');
      expect(response.body.message).toBeTruthy();
    });

    it('should response 200 and toggle like/unlike with accurate likeCount in thread detail', async () => {
      // Arrange
      const app = await createServer(container);
      const dicoding = await registerAndLogin(app, { username: 'dicoding', fullname: 'Dicoding Indonesia' });
      const johndoe = await registerAndLogin(app, { username: 'johndoe', fullname: 'John Doe' });
      await ThreadsTableTestHelper.addThread({ id: 'thread-123', owner: dicoding.userId });
      await CommentsTableTestHelper.addComment({ id: 'comment-123', threadId: 'thread-123', owner: dicoding.userId });

      // Action: both users like the comment
      const like1 = await request(app)
        .put('/threads/thread-123/comments/comment-123/likes')
        .set('Authorization', `Bearer ${dicoding.accessToken}`);
      const like2 = await request(app)
        .put('/threads/thread-123/comments/comment-123/likes')
        .set('Authorization', `Bearer ${johndoe.accessToken}`);

      const detailAfterLikes = await request(app).get('/threads/thread-123');

      // Assert: likeCount should be 2
      expect(like1.status).toEqual(200);
      expect(like1.body.status).toEqual('success');
      expect(like2.status).toEqual(200);
      expect(like2.body.status).toEqual('success');
      expect(detailAfterLikes.body.data.thread.comments[0].likeCount).toEqual(2);

      // Action: dicoding unlikes the comment
      const unlike = await request(app)
        .put('/threads/thread-123/comments/comment-123/likes')
        .set('Authorization', `Bearer ${dicoding.accessToken}`);
      const detailAfterUnlike = await request(app).get('/threads/thread-123');

      // Assert: likeCount should be 1
      expect(unlike.status).toEqual(200);
      expect(unlike.body.status).toEqual('success');
      expect(detailAfterUnlike.body.data.thread.comments[0].likeCount).toEqual(1);
    });
  });
});
