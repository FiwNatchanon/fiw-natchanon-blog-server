import "dotenv/config";
import express from "express";
import cors from "cors";
import assignmentsRouter from "./routes/assignments.mjs";
import postsRouter from "./routes/posts.mjs";

const app = express();
const port = process.env.PORT || 4000;

app.use(
  cors({
    origin: [
      "http://localhost:5173", // Frontend local (Vite)
      "http://localhost:3000", // Frontend local (React แบบอื่น)
      "https://fiw-natchanon-blog.vercel.app", // Frontend ที่ Deploy แล้ว
      // ✅ ให้เปลี่ยน https://your-frontend.vercel.app เป็น URL จริงของ Frontend ที่ deploy แล้ว
    ],
  })
);

app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({ message: "OK" });
});

app.get("/profiles", (req, res) => {
  res.status(200).json({
    data: {
      name: "john",
      age: 20,
    },
  });
});

app.use("/assignments", assignmentsRouter);
app.use("/posts", postsRouter);

if (process.env.VERCEL !== "1") {
  const server = app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use. Kill the old process first.`);
    } else {
      console.error(err.message);
    }
    process.exit(1);
  });
}

export default app;
