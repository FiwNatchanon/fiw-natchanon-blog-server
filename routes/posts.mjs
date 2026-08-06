import { Router } from "express";
import connectionPool from "../utils/db.mjs";
import { validateUpdatePost } from "../middlewares/postValidation.mjs";

const postsRouter = Router();

const POST_SELECT = `
  posts.id,
  posts.image,
  categories.name AS category,
  posts.title,
  posts.description,
  posts.date,
  posts.content,
  statuses.status,
  posts.likes_count
`;

const POST_FROM = `
  FROM posts
  JOIN categories ON posts.category_id = categories.id
  JOIN statuses ON posts.status_id = statuses.id
`;

function buildFilters(category, keyword) {
  const conditions = [];
  const values = [];

  if (category) {
    values.push(category);
    conditions.push(`categories.name ILIKE $${values.length}`);
  }

  if (keyword) {
    values.push(`%${keyword}%`);
    conditions.push(
      `(posts.title ILIKE $${values.length} OR posts.description ILIKE $${values.length} OR posts.content ILIKE $${values.length})`
    );
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  return { whereClause, values };
}

postsRouter.get("/", async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, Number.parseInt(req.query.limit, 10) || 6);
  const { category, keyword } = req.query;

  const { whereClause, values } = buildFilters(category, keyword);
  const offset = (page - 1) * limit;

  try {
    const countResult = await connectionPool.query(
      `SELECT COUNT(*)::int AS total FROM posts
       JOIN categories ON posts.category_id = categories.id
       JOIN statuses ON posts.status_id = statuses.id
       ${whereClause}`,
      values
    );

    const totalPosts = countResult.rows[0].total;
    const totalPages = Math.ceil(totalPosts / limit) || 0;

    const dataValues = [...values, limit, offset];
    const postsResult = await connectionPool.query(
      `SELECT ${POST_SELECT}
       ${POST_FROM}
       ${whereClause}
       ORDER BY posts.date DESC
       LIMIT $${dataValues.length - 1} OFFSET $${dataValues.length}`,
      dataValues
    );

    return res.status(200).json({
      totalPosts,
      totalPages,
      currentPage: page,
      limit,
      posts: postsResult.rows,
      nextPage: page < totalPages ? page + 1 : null,
    });
  } catch {
    return res.status(500).json({
      message: "Server could not read post because database connection",
    });
  }
});

postsRouter.get("/:postId", async (req, res) => {
  const { postId } = req.params;

  try {
    const result = await connectionPool.query(
      `SELECT ${POST_SELECT}
       ${POST_FROM}
       WHERE posts.id = $1`,
      [postId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Server could not find a requested post",
      });
    }

    return res.status(200).json(result.rows[0]);
  } catch {
    return res.status(500).json({
      message: "Server could not read post because database connection",
    });
  }
});

postsRouter.put("/:postId", validateUpdatePost, async (req, res) => {
  const { postId } = req.params;
  const { title, image, category_id, description, content, status_id } =
    req.body;

  try {
    const result = await connectionPool.query(
      `UPDATE posts
       SET title = $1, image = $2, category_id = $3, description = $4, content = $5, status_id = $6
       WHERE id = $7
       RETURNING id`,
      [title, image, category_id, description, content, status_id, postId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Server could not find a requested post to update",
      });
    }

    return res.status(200).json({ message: "Updated post sucessfully" });
  } catch {
    return res.status(500).json({
      message: "Server could not update post because database connection",
    });
  }
});

postsRouter.delete("/:postId", async (req, res) => {
  const { postId } = req.params;

  try {
    const result = await connectionPool.query(
      `DELETE FROM posts WHERE id = $1 RETURNING id`,
      [postId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Server could not find a requested post to delete",
      });
    }

    return res.status(200).json({ message: "Deleted post sucessfully" });
  } catch {
    return res.status(500).json({
      message: "Server could not delete post because database connection",
    });
  }
});

postsRouter.post("/", async (req, res) => {
  const { title, image, category_id, description, content, status_id } = req.body;

  if (!title || !category_id || !description || !content || !status_id) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  try {
    const result = await connectionPool.query(
      `INSERT INTO posts (title, image, category_id, description, content, status_id, date)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       RETURNING *`,
      [title, image, category_id, description, content, status_id]
    );

    return res.status(201).json({
      message: "Post created successfully",
      post: result.rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server could not create post due to database connection error",
    });
  }
});

export default postsRouter;
