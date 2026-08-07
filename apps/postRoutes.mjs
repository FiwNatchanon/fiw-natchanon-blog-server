import { Router } from "express";
import connectionPool from "../utils/db.mjs";
import protectAdmin from "../middlewares/protectAdmin.mjs";
import multer from "multer";
import { createClient } from "@supabase/supabase-js";

// เชื่อมต่อ Supabase Client
const supabaseUrl = process.env.SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || "placeholder-key";
const supabase = createClient(supabaseUrl, supabaseKey);

const postRouter = Router();

// ตั้งค่า Multer สำหรับการอัปโหลดไฟล์ (เก็บไฟล์ใน Memory)
const multerUpload = multer({ storage: multer.memoryStorage() });

// กำหนดฟิลด์ที่จะรับไฟล์
const imageFileUpload = multerUpload.fields([
  { name: "imageFile", maxCount: 1 },
]);

// Route สำหรับการสร้างโพสต์ใหม่
postRouter.post("/", [imageFileUpload, protectAdmin], async (req, res) => {
  try {
    const newPost = req.body;

    // 1) ตรวจสอบว่ามีการแนบไฟล์ภาพมาหรือไม่
    if (!req.files || !req.files.imageFile || !req.files.imageFile[0]) {
      return res.status(400).json({ message: "Image file is required." });
    }

    const file = req.files.imageFile[0];
    const bucketName = "fiw-natchanon-blog";
    const filePath = `posts/${Date.now()}_${file.originalname}`;

    // 2) อัปโหลดไฟล์ไปยัง Supabase Storage
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      throw error;
    }

    // 3) ดึง URL สาธารณะของไฟล์ที่อัปโหลด
    const {
      data: { publicUrl },
    } = supabase.storage.from(bucketName).getPublicUrl(data.path);

    // 4) บันทึกข้อมูลโพสต์ลงในฐานข้อมูล
    const query = `
      INSERT INTO posts (title, image, category_id, description, content, status_id)
      VALUES ($1, $2, $3, $4, $5, $6)
    `;
    const values = [
      newPost.title,
      publicUrl,
      newPost.category_id ? parseInt(newPost.category_id) : null,
      newPost.description,
      newPost.content,
      newPost.status_id ? parseInt(newPost.status_id) : null,
    ];

    await connectionPool.query(query, values);

    // 5) ส่งผลลัพธ์กลับไปยัง client
    return res.status(201).json({ message: "Created post successfully" });
  } catch (err) {
    console.error("Server error creating post:", err);
    return res.status(500).json({
      message: "Server could not create post",
      error: err.message,
    });
  }
});

export default postRouter;
