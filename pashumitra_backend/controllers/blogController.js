const DocBlog = require("../models/Common/blogModel");
const cloudinary = require("cloudinary").v2;
const streamifier = require("streamifier");
const path = require("path");
const axios = require("axios");
const H = require("../services/contentHelpers");

// Cloudinary Config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const visible = { isHidden: { $ne: true } };
const isAdmin = (req) => req.user && req.user.role === "Admin";
const COUNT_TTL = 10 * 60 * 1000; // one counted view/download per IP+doc per 10 min

// Helper for buffer upload with original name + ext
const streamUpload = (buffer, originalname) =>
  new Promise((resolve, reject) => {
    const fileExt = path.extname(originalname).replace(".", "");
    const fileBaseName = path.basename(originalname, path.extname(originalname));
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "doc_blog",
        resource_type: "auto",
        type: "upload", // force public delivery
        public_id: fileBaseName,
        format: fileExt,
      },
      (error, result) => (result ? resolve(result) : reject(error))
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });

// Create Document/Blog (author = logged-in user)
exports.createDocBlog = async (req, res) => {
  try {
    const title = H.trimStr(req.body.title, 200);
    if (!title) return res.status(400).json({ message: "title is required" });
    const caption = H.trimStr(req.body.caption, 500);
    const blogContent = H.trimStr(req.body.blogContent, 20000);

    const author = req.user.id;
    const authorName = await H.resolveName(author, req.user.role);

    let uploadedFile = {};
    if (req.file) {
      const result = await streamUpload(req.file.buffer, req.file.originalname);
      uploadedFile = {
        url: result.secure_url,
        public_id: result.public_id,
        resource_type: result.resource_type,
        name: req.file.originalname,
        fileType: req.file.mimetype,
      };
    }

    const docBlog = await DocBlog.create({
      author,
      authorName,
      title,
      caption,
      blogContent,
      file: uploadedFile,
    });
    res.status(201).json({ message: "Document/Blog created successfully", docBlog });
  } catch (error) {
    console.error("Create DocBlog error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Get all Docs/Blogs (hidden excluded; optional ?page&limit)
exports.getAllDocBlogs = async (req, res) => {
  try {
    const { paged, skip, limit } = H.parsePaging(req);
    let q = DocBlog.find(visible).sort({ createdAt: -1 });
    if (paged) {
      H.setTotal(res, await DocBlog.countDocuments(visible));
      q = q.skip(skip).limit(limit);
    }
    res.json(await q);
  } catch (error) {
    console.error("Fetch Docs error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

async function bump(req, res, field) {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid id" });
    const key = `${field}:${req.ip}:${id}`;
    let doc;
    if (H.firstWithin(key, COUNT_TTL)) {
      doc = await DocBlog.findOneAndUpdate({ _id: id, ...visible }, { $inc: { [field]: 1 } }, { new: true });
    } else {
      doc = await DocBlog.findOne({ _id: id, ...visible });
    }
    if (!doc) return res.status(404).json({ message: "Document not found" });
    res.json(doc);
  } catch (error) {
    console.error(`Increment ${field} error:`, error);
    res.status(500).json({ message: "Server error" });
  }
}
exports.incrementViews = (req, res) => bump(req, res, "views");
exports.incrementDownloads = (req, res) => bump(req, res, "downloads");

// Force Download Route (public: opened in a new tab)
exports.downloadDocBlog = async (req, res) => {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid id" });
    const doc = await DocBlog.findOne({ _id: id, ...visible });
    if (!doc || !doc.file?.url) {
      return res.status(404).json({ message: "File not found" });
    }
    const response = await axios({ url: doc.file.url, method: "GET", responseType: "stream" });
    const safeName = String(doc.file.name || "document.pdf").replace(/[\r\n"]/g, "");
    res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
    res.setHeader("Content-Type", doc.file.fileType || "application/pdf");
    response.data.pipe(res);
  } catch (error) {
    console.error("Download error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Edit own doc/blog text fields
exports.updateDocBlog = async (req, res) => {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid id" });
    const doc = await DocBlog.findById(id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    if (!isAdmin(req) && String(doc.author) !== req.user.id) {
      return res.status(403).json({ message: "You can only edit your own documents" });
    }
    if (req.body.title !== undefined) {
      const t = H.trimStr(req.body.title, 200);
      if (!t) return res.status(400).json({ message: "title cannot be empty" });
      doc.title = t;
    }
    if (req.body.caption !== undefined) doc.caption = H.trimStr(req.body.caption, 500) || "";
    if (req.body.blogContent !== undefined) doc.blogContent = H.trimStr(req.body.blogContent, 20000) || "";
    await doc.save();
    res.json({ message: "Document updated", docBlog: doc });
  } catch (error) {
    console.error("Update doc error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Delete own doc/blog (+ Cloudinary file when public_id is stored)
exports.deleteDocBlog = async (req, res) => {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid id" });
    const doc = await DocBlog.findById(id);
    if (!doc) return res.status(404).json({ message: "Document not found" });
    if (!isAdmin(req) && String(doc.author) !== req.user.id) {
      return res.status(403).json({ message: "You can only delete your own documents" });
    }
    await DocBlog.deleteOne({ _id: id });
    if (doc.file?.public_id) H.destroyAsset(doc.file.public_id, doc.file.resource_type).catch(() => {});
    res.json({ message: "Document deleted" });
  } catch (error) {
    console.error("Delete doc error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Doctor: my docs with engagement (views, downloads)
exports.getMyDocs = async (req, res) => {
  try {
    const { skip, limit } = H.parsePaging(req, { force: true });
    const filter = { author: req.user.id };
    const [total, docs] = await Promise.all([
      DocBlog.countDocuments(filter),
      DocBlog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);
    H.setTotal(res, total);
    res.json(docs.map((d) => ({ ...d, views: d.views || 0, downloads: d.downloads || 0 })));
  } catch (error) {
    console.error("My docs error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getDocCountByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    if (!H.isId(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });
    const count = await DocBlog.countDocuments({ author: doctorId });
    res.json({ total: count });
  } catch (error) {
    res.status(500).json({ message: "Error fetching doc count" });
  }
};

exports.getRecentDocsByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    if (!H.isId(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });
    const filter = { author: doctorId };
    if (!(req.user && (req.user.role === "Admin" || req.user.id === doctorId))) Object.assign(filter, visible);
    const docs = await DocBlog.find(filter).sort({ createdAt: -1 }).limit(5);
    res.json(docs);
  } catch (error) {
    res.status(500).json({ message: "Error fetching recent docs" });
  }
};
