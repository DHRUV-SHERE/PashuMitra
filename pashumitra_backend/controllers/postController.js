const Post = require("../models/Common/postModel");
const cloudinary = require("cloudinary").v2;
const streamifier = require("streamifier");
const H = require("../services/contentHelpers");

// Cloudinary config (ensure env vars are set)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const streamUpload = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: "post_images", resource_type: "auto" },
      (error, result) => (result ? resolve(result) : reject(error))
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });

const visible = { isHidden: { $ne: true } };

function parseHashtags(raw) {
  let list = [];
  if (Array.isArray(raw)) list = raw;
  else if (typeof raw === "string") list = raw.split(",");
  return list
    .filter((h) => typeof h === "string")
    .map((h) => h.trim().slice(0, 30))
    .filter(Boolean)
    .slice(0, 10);
}

const isAdmin = (req) => req.user.role === "Admin";

// Create Post (author always = authenticated user)
exports.createPost = async (req, res) => {
  try {
    const title = H.trimStr(req.body.title, 150);
    const description = H.trimStr(req.body.description, 5000);
    if (!title || !description) {
      return res.status(400).json({ message: "title and description are required" });
    }
    const authorId = req.user.id;
    const authorName = await H.resolveName(authorId, req.user.role);

    const uploadedImages = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const result = await streamUpload(file.buffer);
        uploadedImages.push({
          url: result.secure_url,
          public_id: result.public_id,
          resource_type: result.resource_type,
        });
      }
    }

    const post = await Post.create({
      author: authorId,
      authorName,
      title,
      description,
      hashtags: parseHashtags(req.body.hashtags),
      images: uploadedImages,
    });
    res.status(201).json({ message: "Post created successfully", post });
  } catch (error) {
    console.error("Create post error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getAllPosts = async (req, res) => {
  try {
    const { paged, skip, limit } = H.parsePaging(req);
    let q = Post.find(visible).sort({ createdAt: -1 });
    if (paged) {
      H.setTotal(res, await Post.countDocuments(visible));
      q = q.skip(skip).limit(limit);
    }
    res.json(await q);
  } catch (error) {
    console.error("Get posts error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Like / Unlike (uses the authenticated user, ignores any body userId)
exports.toggleLike = async (req, res) => {
  try {
    const { postId } = req.params;
    if (!H.isId(postId)) return res.status(400).json({ message: "Invalid post id" });
    const userId = req.user.id;

    const existing = await Post.findOne({ _id: postId, ...visible }).select("likes author title");
    if (!existing) return res.status(404).json({ message: "Post not found" });

    const wasLiked = existing.likes.some((id) => String(id) === userId);
    await Post.updateOne(
      { _id: postId },
      wasLiked ? { $pull: { likes: userId } } : { $addToSet: { likes: userId } }
    );
    const post = await Post.findById(postId)
      .populate("author", "email")
      .populate("comments.user", "email");

    if (!wasLiked && String(existing.author) !== userId && H.firstWithin(`like:${userId}:${postId}`, 3600000)) {
      H.resolveName(userId, req.user.role)
        .then((name) =>
          H.notify({
            userIds: [existing.author],
            type: "post",
            title: "New like on your post",
            message: `${name} liked your post "${existing.title}"`,
            data: { postId, kind: "like" },
          })
        )
        .catch(() => {});
    }

    res.json({
      message: wasLiked ? "Post unliked" : "Post liked",
      likesCount: post.likes.length,
      likes: post.likes,
      post,
    });
  } catch (error) {
    console.error("Like error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    if (!H.isId(postId)) return res.status(400).json({ message: "Invalid post id" });
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!text) return res.status(400).json({ message: "text is required" });
    if (text.length > 500) return res.status(400).json({ message: "Comment must be 500 characters or fewer" });

    const post0 = await Post.findOne({ _id: postId, ...visible }).select("author title");
    if (!post0) return res.status(404).json({ message: "Post not found" });

    const userName = await H.resolveName(req.user.id, req.user.role);
    const post = await Post.findByIdAndUpdate(
      postId,
      { $push: { comments: { user: req.user.id, userName, text } } },
      { new: true }
    );

    if (String(post0.author) !== req.user.id) {
      H.notify({
        userIds: [post0.author],
        type: "post",
        title: "New comment on your post",
        message: `${userName} commented on "${post0.title}": ${text.slice(0, 80)}`,
        data: { postId, kind: "comment" },
      });
    }
    res.status(201).json({ message: "Comment added", post });
  } catch (error) {
    console.error("Add comment error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Delete a comment: comment author, post owner or Admin
exports.deleteComment = async (req, res) => {
  try {
    const { postId, commentId } = req.params;
    if (!H.isId(postId) || !H.isId(commentId)) return res.status(400).json({ message: "Invalid id" });
    const post = await Post.findById(postId).select("author comments");
    if (!post) return res.status(404).json({ message: "Post not found" });
    const c = post.comments.id(commentId);
    if (!c) return res.status(404).json({ message: "Comment not found" });
    if (!isAdmin(req) && String(c.user) !== req.user.id && String(post.author) !== req.user.id) {
      return res.status(403).json({ message: "You cannot delete this comment" });
    }
    const updated = await Post.findByIdAndUpdate(postId, { $pull: { comments: { _id: commentId } } }, { new: true });
    res.json({ message: "Comment deleted", post: updated });
  } catch (error) {
    console.error("Delete comment error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Edit own post (title / description / hashtags)
exports.updatePost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid post id" });
    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    if (!isAdmin(req) && String(post.author) !== req.user.id) {
      return res.status(403).json({ message: "You can only edit your own posts" });
    }
    if (req.body.title !== undefined) {
      const t = H.trimStr(req.body.title, 150);
      if (!t) return res.status(400).json({ message: "title cannot be empty" });
      post.title = t;
    }
    if (req.body.description !== undefined) {
      const d = H.trimStr(req.body.description, 5000);
      if (!d) return res.status(400).json({ message: "description cannot be empty" });
      post.description = d;
    }
    if (req.body.hashtags !== undefined) post.hashtags = parseHashtags(req.body.hashtags);
    await post.save();
    res.json({ message: "Post updated", post });
  } catch (error) {
    console.error("Update post error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Delete own post (+ Cloudinary images)
exports.deletePost = async (req, res) => {
  try {
    const { id } = req.params;
    if (!H.isId(id)) return res.status(400).json({ message: "Invalid post id" });
    const post = await Post.findById(id);
    if (!post) return res.status(404).json({ message: "Post not found" });
    if (!isAdmin(req) && String(post.author) !== req.user.id) {
      return res.status(403).json({ message: "You can only delete your own posts" });
    }
    await Post.deleteOne({ _id: id });
    Promise.all((post.images || []).map((i) => H.destroyAsset(i.public_id, i.resource_type))).catch(() => {});
    res.json({ message: "Post deleted" });
  } catch (error) {
    console.error("Delete post error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Doctor: my posts with engagement
exports.getMyPosts = async (req, res) => {
  try {
    const { skip, limit } = H.parsePaging(req, { force: true });
    const filter = { author: req.user.id };
    const [total, posts] = await Promise.all([
      Post.countDocuments(filter),
      Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);
    H.setTotal(res, total);
    const likerIds = [];
    posts.forEach((p) => (p.likes || []).forEach((l) => likerIds.push(l)));
    const names = await H.resolveNames(likerIds);
    res.json(
      posts.map((p) => ({
        ...p,
        likesCount: (p.likes || []).length,
        commentsCount: (p.comments || []).length,
        likes: (p.likes || []).map((id) => ({ userId: id, name: names.get(String(id)) || "User" })),
        comments: (p.comments || []).map((c) => ({
          _id: c._id,
          user: c.user,
          userName: c.userName,
          text: c.text,
          createdAt: c.createdAt,
        })),
      }))
    );
  } catch (error) {
    console.error("My posts error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Total posts by doctor
exports.getPostCountByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    if (!H.isId(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });
    const count = await Post.countDocuments({ author: doctorId });
    res.json({ total: count });
  } catch (error) {
    res.status(500).json({ message: "Error fetching post count" });
  }
};

// Recent posts by doctor
exports.getRecentPostsByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    if (!H.isId(doctorId)) return res.status(400).json({ message: "Invalid doctor id" });
    const filter = { author: doctorId };
    if (!(req.user && (req.user.role === "Admin" || req.user.id === doctorId))) Object.assign(filter, visible);
    const posts = await Post.find(filter).sort({ createdAt: -1 }).limit(5);
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: "Error fetching posts" });
  }
};
