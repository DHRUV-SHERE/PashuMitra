"use client";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { Heart, MessageCircle, X, ImageIcon, Newspaper } from "lucide-react";
import { EmptyState } from "../../Dashboard";
import toast from "react-hot-toast";
import { API_BASE_URL, apiFetch } from "../../../config/api";

export default function FarmerPosts() {
  const [posts, setPosts] = useState([]);
  const [newComments, setNewComments] = useState({});
  const [activePostId, setActivePostId] = useState(null); // which post drawer is open

  const storedUser = JSON.parse(localStorage.getItem("user"));
  const userId = storedUser?._id;

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/posts`);
        setPosts(res.data);
      } catch (err) {
        console.error("Fetch posts error:", err);
      }
    };
    fetchPosts();
  }, []);

  const handleLike = async (postId) => {
    try {
      const res = await apiFetch(
        `${API_BASE_URL}/api/posts/${postId}/like`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Could not update like");
        return;
      }
      if (data.post) {
        setPosts((prev) => prev.map((p) => (p._id === postId ? data.post : p)));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update like");
    }
  };

  const handleAddComment = async (postId) => {
    const text = newComments[postId]?.trim();
    if (!text) return;
    if (text.length > 500) {
      toast.error("Comments can be at most 500 characters.");
      return;
    }

    try {
      const res = await apiFetch(
        `${API_BASE_URL}/api/posts/${postId}/comment`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, text }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Could not add comment");
        return;
      }
      if (data.post) {
        setPosts((prev) => prev.map((p) => (p._id === postId ? data.post : p)));
        setNewComments((prev) => ({ ...prev, [postId]: "" }));

        toast.success("Comment added successfully!", {
          duration: 4000,
          position: "bottom-right",
          style: {
            backgroundColor: "#4CAF50",
            color: "#fff",
            fontWeight: "bold",
            borderRadius: "8px",
          },
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add comment");
    }
  };

  return (
    <div className="w-full">
      {posts.length === 0 && (
        <EmptyState icon={Newspaper} title="No posts yet" description="Posts from doctors will appear here." />
      )}
      <div className="columns-1 sm:columns-2 xl:columns-3 2xl:columns-4 gap-4">
        {posts.map((post) => {
          const isLiked = post.likes?.includes(userId);
          const isActive = activePostId === post._id;

          return (
            <div
              key={post._id}
              className="break-inside-avoid relative bg-white rounded-xl shadow-sm border border-gray-200 w-full mb-4 overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center space-x-3 px-4 py-3">
                <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-semibold">
                  Dr
                </div>
                <h3 className="text-sm font-semibold text-gray-900">
                  {post.authorName || "Doctor"}
                </h3>
              </div>

              {/* Post Image */}
              <div className="w-full max-h-[320px] bg-gray-100 overflow-hidden flex justify-center items-center">
                {post.images?.[0]?.url ? (
                  <img
                    src={post.images[0].url}
                    alt={post.title ? `Image for ${post.title}` : "Post"}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex h-40 w-full items-center justify-center text-gray-400" role="img" aria-label="No image attached">
                    <ImageIcon size={40} aria-hidden="true" />
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-4">
                <h4 className="text-sm font-semibold text-gray-900 mb-1">{post.title}</h4>
                <p className="text-gray-600 text-sm mb-2">{post.description}</p>

                {/* Hashtags */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {post.hashtags?.map((tag, i) => (
                    <span
                      key={i}
                      className=" text-blue-600 py-1 rounded-full text-sm"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex justify-evenly text-gray-600 text-sm border-t pt-3">
                  <button
                    onClick={() => handleLike(post._id)}
                    className={`flex items-center gap-1 min-h-[44px] px-3 ${
                      isLiked ? "text-pink-500" : "text-gray-600"
                    }`}
                  >
                    <Heart
                      className="w-5 h-5"
                      fill={isLiked ? "pink" : "none"}
                    />
                    {post.likes?.length || 0}
                  </button>

                  <button
                    className="flex items-center gap-1 min-h-[44px] px-3"
                    onClick={() => setActivePostId(isActive ? null : post._id)}
                  >
                    <MessageCircle className="w-5 h-5" />
                    {post.comments?.length || 0}
                  </button>
                </div>
              </div>

                                          <>
                {isActive && (
                  <>
                    {/* Backdrop (click to close) */}
                    <div
                      onClick={() => setActivePostId(null)}
                      className="absolute inset-0 bg-black bg-opacity-30"
                    ></div>

                    <div
                      className="absolute bottom-0 left-0 right-0 bg-white border-t rounded-t-xl shadow-lg h-2/3 p-4 flex flex-col z-10"
                    >
                      {/* Drawer Header with close button */}
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="font-semibold text-gray-900">
                          Comments
                        </h4>
                        <button
                          onClick={() => setActivePostId(null)}
                          aria-label="Close comments"
                          className="text-gray-500 hover:text-gray-800 min-h-[44px] min-w-[44px] flex items-center justify-center"
                        >
                          <X className="w-5 h-5" aria-hidden="true" />
                        </button>
                      </div>

                      {/* Comments list */}
                      <div className="flex-1 overflow-y-auto space-y-2">
                        {post.comments?.map((c, idx) => (
                          <div key={idx} className="text-sm text-gray-700">
                            <span className="font-semibold">
                              {c.userName || "User"}:
                            </span>{" "}
                            {c.text}
                          </div>
                        ))}
                      </div>

                      {/* Add comment input */}
                      <div className="flex mt-2">
                        <input
                          type="text"
                          placeholder="Add a comment..."
                          maxLength={500}
                          aria-label="Add a comment"
                          value={newComments[post._id] || ""}
                          onChange={(e) =>
                            setNewComments((prev) => ({
                              ...prev,
                              [post._id]: e.target.value,
                            }))
                          }
                          className="flex-1 min-h-[44px] border border-gray-300 rounded-l-lg px-3 text-sm"
                        />
                        <button
                          onClick={() => handleAddComment(post._id)}
                          className="bg-blue-600 hover:bg-blue-700 text-white px-4 min-h-[44px] rounded-r-lg text-sm font-medium"
                        >
                          Post
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </>
            </div>
          );
        })}
      </div>
    </div>
  );
}
