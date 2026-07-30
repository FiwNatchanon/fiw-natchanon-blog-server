export function validateCreatePost(req, res, next) {
  const { title, image, category_id, description, content, status_id } =
    req.body ?? {};

  if (
    !title ||
    !image ||
    category_id === undefined ||
    category_id === null ||
    !description ||
    !content ||
    status_id === undefined ||
    status_id === null
  ) {
    return res.status(400).json({
      message:
        "Server could not create post because there are missing data from client",
    });
  }

  next();
}
