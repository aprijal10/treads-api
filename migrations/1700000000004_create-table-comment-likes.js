export const up = (pgm) => {
  pgm.createTable('comment_likes', {
    id: {
      type: 'VARCHAR(50)',
      primaryKey: true,
    },
    'comment_id': {
      type: 'VARCHAR(50)',
      notNull: true,
      references: 'comments(id)',
      onDelete: 'CASCADE',
    },
    owner: {
      type: 'VARCHAR(50)',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
  });

  pgm.addConstraint(
    'comment_likes',
    'unique_comment_id_and_owner',
    'UNIQUE(comment_id, owner)',
  );
};

export const down = (pgm) => {
  pgm.dropTable('comment_likes');
};
