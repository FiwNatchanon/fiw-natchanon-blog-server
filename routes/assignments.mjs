import { Router } from "express";
import connectionPool from "../utils/db.mjs";
import { validateCreatePost } from "../middlewares/postValidation.mjs";

const assignmentsRouter = Router();

assignmentsRouter.post("/", validateCreatePost, async (req, res) => {
  const { title, image, category_id, description, content, status_id } =
    req.body;

  try {
    await connectionPool.query(
      `INSERT INTO posts (title, image, category_id, description, content, status_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [title, image, category_id, description, content, status_id]
    );

    return res.status(201).json({ message: "Created post successfully" });
  } catch {
    return res.status(500).json({
      message: "Server could not create post because database connection",
    });
  }
});

export default assignmentsRouter;
