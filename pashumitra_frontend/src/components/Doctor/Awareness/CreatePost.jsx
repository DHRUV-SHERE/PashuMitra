"use client";

import { useState, useRef } from "react";
import { PlusCircle, Heart, Share2, X } from "lucide-react";
import toast from "react-hot-toast";
import resources from "../../../resource"; // 👈 तुझा loader resource
import { API_BASE_URL, apiFetch } from "../../../config/api";
import { Panel } from "../../Dashboard";

const CreatePostTab = () => {
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postTags, setPostTags] = useState("");
  const [mediaFiles, setMediaFiles] = useState([]);
  const [loading, setLoading] = useState(false); // 🔹 loader state
  const fileInputRef = useRef(null);

  const handleMediaUpload = (e) => {
    const files = Array.from(e.target.files);

    if (mediaFiles.length + files.length > 5) {
      toast.error("You can upload a maximum of 5 media files.");
      return;
    }

    const previews = files.map((file) => ({
      url: URL.createObjectURL(file),
      type: file.type,
      file,
    }));

    setMediaFiles((prev) => [...prev, ...previews]);
  };

  const handleSubmit = async () => {
    if (!postTitle.trim() && !postContent.trim() && mediaFiles.length === 0) {
      toast.error("Please add some content or media before publishing.");
      return;
    }

    try {
      const userData = JSON.parse(localStorage.getItem("user"));
      if (!userData || !userData._id) {
        toast.error("User not found. Please login again.");
        return;
      }

      setLoading(true); // 🔹 start loader

      const formData = new FormData();
      formData.append("title", postTitle);
      formData.append("description", postContent);
      formData.append("hashtags", postTags);
      formData.append("author", userData._id);

      mediaFiles.forEach((fileObj) => {
        formData.append("images", fileObj.file);
      });

      const res = await apiFetch(`${API_BASE_URL}/api/posts/create`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Failed to create post");

      toast.success("Post published successfully!");
      setPostTitle("");
      setPostContent("");
      setPostTags("");
      setMediaFiles([]);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Error creating post. Please try again.");
    } finally {
      setLoading(false); // 🔹 stop loader
    }
  };

  const removeMedia = (index) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      {/* Create Post Form */}
      <Panel
        title="Create awareness post"
        description="Share guidance with farmers. Up to 5 images or videos."
        className="relative"
      >
        {/* Loader Overlay (only on form) */}
        {loading && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-xl z-20">
            <img
              src={resources.CustomLoader.src}
              alt="Uploading..."
              className="w-20 h-20"
            />
          </div>
        )}

        <div className="space-y-3">
          <input
            type="text"
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            placeholder="Post title"
            aria-label="Post title"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />

          <textarea
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="Write your content"
            aria-label="Post content"
            rows={6}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />

          <input
            type="text"
            value={postTags}
            onChange={(e) => setPostTags(e.target.value)}
            placeholder="Tags (comma separated)"
            aria-label="Tags"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />

          {/* Instagram style media upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Media (max 5 files)
            </label>
            <button
              type="button"
              aria-label="Add media"
              onClick={() => fileInputRef.current.click()}
              className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center cursor-pointer hover:border-blue-500 transition"
            >
              <PlusCircle className="w-8 h-8 text-gray-400" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={handleMediaUpload}
            />
          </div>

          <button
            className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? "Uploading..." : "Publish Post"}
          </button>
        </div>
      </Panel>

      {/* Live Preview */}
      <Panel title="Live preview" description="How the post will appear to farmers">
        <div className="border border-gray-200 p-4 rounded-lg">
          <h3 className="font-medium text-gray-900">
            {postTitle || "Post Title"}
          </h3>
          <p className="text-gray-700">{postContent || "Post Content"}</p>
          <div className="mt-2">
            {postTags ? (
              postTags.split(",").map((tag, idx) => (
                <span
                  key={idx}
                  className="inline-block bg-blue-100 text-blue-800 text-sm font-medium mr-2 px-2.5 py-0.5 rounded"
                >
                  {tag.trim()}
                </span>
              ))
            ) : (
              <span className="text-gray-500">No Tags</span>
            )}
          </div>
          {mediaFiles.length > 0 && (
            <div className="mt-4 flex space-x-4 overflow-x-auto pb-2">
              {mediaFiles.map((media, idx) => (
                <div key={idx} className="relative flex-shrink-0">
                  {media.type.startsWith("image") ? (
                    <img
                      src={media.url}
                      alt="Preview"
                      className="rounded-lg max-h-60 object-cover"
                    />
                  ) : (
                    <video
                      controls
                      src={media.url}
                      className="rounded-lg max-h-60"
                    />
                  )}
                  <button
                    type="button"
                    aria-label="Remove media"
                    onClick={() => removeMedia(idx)}
                    className="absolute top-1 right-1 bg-black/50 p-1 rounded-full text-white hover:bg-black/70"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center mt-3 space-x-4 text-sm text-gray-600">
            <button className="flex items-center">
              <Heart className="w-4 h-4 mr-1" /> Like
            </button>
            <button className="flex items-center">
              <Share2 className="w-4 h-4 mr-1" /> Share
            </button>
          </div>
        </div>
      </Panel>
    </div>
  );
};

export default CreatePostTab;
