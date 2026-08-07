import { Router } from "express";
import multer from "multer";
import { createClient } from "@supabase/supabase-js";
import pool from "../utils/db.mjs";
import protectUser from "../middlewares/protectUser.mjs";

const supabaseUrl = process.env.SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || "placeholder-key";
const supabase = createClient(supabaseUrl, supabaseKey);

const multerUpload = multer({ storage: multer.memoryStorage() });
const avatarUpload = multerUpload.single("avatar");

const profilesRouter = Router();

profilesRouter.get("/", (req, res) => {
  res.status(200).json({
    data: {
      name: "john",
      age: 20,
    },
  });
});

profilesRouter.put("/", [protectUser, avatarUpload], async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, username } = req.body;
    const file = req.file;

    let profilePicUrl = undefined;

    if (file) {
      const bucketName = "fiw-natchanon-blog";
      const filePath = `avatars/${userId}_${Date.now()}_${file.originalname}`;

      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(filePath, file.buffer, {
          contentType: file.mimetype,
          upsert: true,
        });

      if (error) {
        console.error("Supabase Storage Upload Error:", error);
        return res.status(500).json({ error: "Failed to upload avatar image" });
      }

      const { data: publicUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(data.path);

      profilePicUrl = publicUrlData.publicUrl;
    }

    if (username) {
      const checkUserQuery = `SELECT id FROM users WHERE username = $1 AND id != $2`;
      const { rows: existing } = await pool.query(checkUserQuery, [username, userId]);
      if (existing.length > 0) {
        return res.status(400).json({ error: "This username is already taken" });
      }
    }

    const updateQuery = `
      UPDATE users
      SET 
        name = COALESCE($1, name),
        username = COALESCE($2, username),
        profile_pic = COALESCE($3, profile_pic)
      WHERE id = $4
      RETURNING *;
    `;
    const values = [name || null, username || null, profilePicUrl || null, userId];
    const { rows } = await pool.query(updateQuery, values);

    if (!rows.length) {
      return res.status(404).json({ error: "User not found" });
    }

    const updatedUser = rows[0];
    return res.status(200).json({
      message: "Profile updated successfully",
      user: {
        id: updatedUser.id,
        email: req.user.email,
        username: updatedUser.username,
        name: updatedUser.name,
        role: updatedUser.role,
        profilePic: updatedUser.profile_pic,
      },
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default profilesRouter;
