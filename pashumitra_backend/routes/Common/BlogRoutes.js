const express = require("express");
const multer = require("multer");
const {
  createDocBlog,
  getAllDocBlogs,
  incrementViews,
  incrementDownloads,
  downloadDocBlog,
} = require("../../controllers/blogController");

const { requireRole } = require("../../middleware/auth");
const router = express.Router();
const { docUpload } = require("../../middleware/upload");
const upload = docUpload;

// Doctor side
router.post("/create", requireRole("Doctor", "Admin"), upload.single("file"), createDocBlog);
// Farmer side
router.get("/", getAllDocBlogs);
router.put("/:id/view", incrementViews);
router.put("/:id/download", incrementDownloads);
router.get("/:id/download", downloadDocBlog);

module.exports = router;
