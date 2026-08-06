import "dotenv/config";
import express from "express";
import cors from "cors";
import healthRouter from "./routes/health.mjs";
import profilesRouter from "./routes/profiles.mjs";
import assignmentsRouter from "./routes/assignments.mjs";
import postsRouter from "./routes/posts.mjs";
import authRouter from "./routes/auth.mjs";
import protectUser from "./middlewares/protectUser.mjs";
import protectAdmin from "./middlewares/protectAdmin.mjs";

const app = express();
const port = process.env.PORT || 4000;

app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:3000",
      "https://fiw-natchanon-blog.vercel.app",
    ],
  })
);

app.use(express.json());

app.use("/health", healthRouter);
app.use("/profiles", profilesRouter);
app.use("/assignments", assignmentsRouter);
app.use("/posts", postsRouter);
app.use("/auth", authRouter);

app.get("/protected-route", protectUser, (req, res) => {
  res.json({ message: "This is protected content", user: req.user });
});

app.get("/admin-only", protectAdmin, (req, res) => {
  res.json({ message: "This is admin-only content", admin: req.user });
});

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
