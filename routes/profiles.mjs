import { Router } from "express";

const profilesRouter = Router();

profilesRouter.get("/", (req, res) => {
  res.status(200).json({
    data: {
      name: "john",
      age: 20,
    },
  });
});

export default profilesRouter;
