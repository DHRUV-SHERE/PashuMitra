const express = require("express");
const { requireRole } = require("../../middleware/auth");
const router = express.Router();
const {
  createPost, getAllPosts, toggleLike, addComment, deleteComment,
  updatePost, deletePost, getMyPosts,
} = require("../../controllers/postController");

const { postUpload } = require("../../middleware/upload");
const upload = postUpload;

// Create post with multiple images (author = logged-in user)
router.post("/create", requireRole("Doctor", "Admin"), upload.array("images", 5), createPost);

// Doctor: my posts with engagement (must precede /:id routes)
router.get("/mine", requireRole("Doctor"), getMyPosts);

// List (optional ?page&limit -> X-Total-Count header)
router.get("/", getAllPosts);

// Like / Unlike post
router.put("/:postId/like", toggleLike);

// Comments
router.post("/:postId/comment", addComment);
router.delete("/:postId/comment/:commentId", deleteComment);

// Owner / Admin edit + delete
router.put("/:id", requireRole("Doctor", "Admin"), updatePost);
router.delete("/:id", requireRole("Doctor", "Admin"), deletePost);

module.exports = router;
