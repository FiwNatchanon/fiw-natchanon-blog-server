const postFields = [
  { key: "title", label: "Title", type: "string" },
  { key: "image", label: "Image", type: "string" },
  { key: "category_id", label: "Category_id", type: "number" },
  { key: "description", label: "Description", type: "string" },
  { key: "content", label: "Content", type: "string" },
  { key: "status_id", label: "Status_id", type: "number" },
];

function validatePostBody(req, res, next) {
  const body = req.body ?? {};

  for (const field of postFields) {
    const value = body[field.key];

    if (
      value === undefined ||
      value === null ||
      (field.type === "string" && value === "")
    ) {
      return res.status(400).json({ message: `${field.label} is required` });
    }

    if (field.type === "string" && typeof value !== "string") {
      return res
        .status(400)
        .json({ message: `${field.label} must be a string` });
    }

    if (field.type === "number" && typeof value !== "number") {
      return res
        .status(400)
        .json({ message: `${field.label} must be a number` });
    }
  }

  next();
}

export const validateCreatePost = validatePostBody;
export const validateUpdatePost = validatePostBody;
