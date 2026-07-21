import express from "express";

const app = express();
const port = process.env.PORT || 4000;

app.get("/profiles", (req, res) => {
  res.status(200).json({
    data: {
      name: "john",
      age: 20,
    },
  });
});

if (process.env.VERCEL !== "1") {
  app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}

export default app;
