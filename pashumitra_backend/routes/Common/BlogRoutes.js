const express = require("express");
const {
  createDocBlog,
  getAllDocBlogs,
  incrementViews,
  incrementDownloads,
  downloadDocBlog,
  updateDocBlog,
  deleteDocBlog,
  getMyDocs,
} = require("../../controllers/blogController");

const { requireRole } = require("../../middleware/auth");
const router = express.Router();
const { docUpload } = require("../../middleware/upload");
const upload = docUpload;

// Doctor side (author = logged-in user)
router.post("/create", requireRole("Doctor", "Admin"), upload.single("file"), createDocBlog);
router.get("/mine", requireRole("Doctor"), getMyDocs);
// Farmer side
router.get("/", getAllDocBlogs);
router.put("/:id/view", incrementViews);
router.put("/:id/download", incrementDownloads);
router.get("/:id/download", downloadDocBlog); // public (opened in a new tab)
// Owner / Admin edit + delete
router.put("/:id", requireRole("Doctor", "Admin"), updateDocBlog);
router.delete("/:id", requireRole("Doctor", "Admin"), deleteDocBlog);

module.exports = router;
