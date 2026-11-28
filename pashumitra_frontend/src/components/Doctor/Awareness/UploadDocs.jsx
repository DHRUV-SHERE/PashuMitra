import { useState, useRef } from "react"
import { Upload, FileText, X } from "lucide-react"
import toast from "react-hot-toast"
import axios from "axios"
import resources from "../../../resource" // 👈 तुझा custom loader
import { API_BASE_URL } from "../../../config/api";
import { Panel } from "../../Dashboard";

const UploadDocsTab = () => {
  const [uploadTitle, setUploadTitle] = useState("")
  const [uploadCaption, setUploadCaption] = useState("")
  const [blogContent, setBlogContent] = useState("")
  const [filePreview, setFilePreview] = useState(null)
  const [loading, setLoading] = useState(false) // 🔹 loader state
  const fileInputRef = useRef(null)

  const storedUser = JSON.parse(localStorage.getItem("user"))
  const author = storedUser?._id

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const previewURL = URL.createObjectURL(file)
      setFilePreview({ url: previewURL, name: file.name, type: file.type, file })
    }
  }

  const removeFile = () => {
    setFilePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = null
  }

  const handleSubmit = async () => {
    if (!uploadTitle.trim()) {
      toast.error("Please enter a title.")
      return
    }
    if (!filePreview && !blogContent.trim()) {
      toast.error("Please upload a file or write a blog.")
      return
    }

    try {
      setLoading(true) // 🔹 start loader

      const formData = new FormData()
      formData.append("title", uploadTitle)
      formData.append("caption", uploadCaption)
      formData.append("blogContent", blogContent)
      formData.append("author", author)
      if (filePreview?.file) {
        formData.append("file", filePreview.file)
      }

      const res = await axios.post(`${API_BASE_URL}/api/docs/create`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })

      if (res.data?.docBlog) {
        toast.success("Document/Blog uploaded successfully!", {
          duration: 4000,
          position: "bottom-right",
          style: {
            backgroundColor: "#059669",
            color: "#fff",
            fontWeight: "bold",
            borderRadius: "8px",
          },
        })
        // Reset form
        setUploadTitle("")
        setUploadCaption("")
        setBlogContent("")
        removeFile()
      }
    } catch (err) {
      console.error("Upload error:", err)
      toast.error(err.response?.data?.message || "Upload failed. Try again.")
    } finally {
      setLoading(false) // 🔹 stop loader
    }
  }

  return (
    <div>
      <Panel
        title="Upload documentation or write a blog"
        description="Attach a file, write content, or both."
        className="relative"
      >
        {/* Loader Overlay (only inside card) */}
        {loading && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-xl z-20">
            <img src={resources.CustomLoader.src} alt="Uploading..." className="w-20 h-20" />
          </div>
        )}

        {/* Title & Caption */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          <input
            type="text"
            value={uploadTitle}
            onChange={(e) => setUploadTitle(e.target.value)}
            placeholder="Document title"
            aria-label="Document title"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <input
            type="text"
            value={uploadCaption}
            onChange={(e) => setUploadCaption(e.target.value)}
            placeholder="Brief description"
            aria-label="Brief description"
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Upload Area */}
        {!filePreview && (
          <label className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center block cursor-pointer hover:border-blue-400 mb-4 text-sm text-gray-600">
            <Upload className="w-8 h-8 mx-auto text-gray-400 mb-2" />
            <p>Click or drag and drop a file here</p>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept="image/*,video/*,application/pdf"
              onChange={handleFileUpload}
            />
          </label>
        )}

        {/* File Preview */}
        {filePreview && (
          <div className="mt-4 p-4 border rounded-lg relative">
            <button
              type="button"
              aria-label="Remove file"
              onClick={removeFile}
              className="absolute top-2 right-2 bg-black/60 p-1 rounded-full text-white hover:bg-black/80"
            >
              <X className="w-4 h-4" />
            </button>
            <p className="font-medium">{filePreview.name}</p>
            {filePreview.type.startsWith("image") && (
              <img src={filePreview.url} alt="Preview" className="max-h-60 mt-2 rounded-lg" />
            )}
            {filePreview.type.startsWith("video") && (
              <video controls src={filePreview.url} className="max-h-60 mt-2 rounded-lg" />
            )}
            {filePreview.type === "application/pdf" && (
              <iframe src={filePreview.url} title="PDF Preview" className="w-full h-60 mt-2 rounded-lg" />
            )}
          </div>
        )}

        {/* Blog Writing Area */}
        <div className="mt-4">
          <label className="flex items-center mb-2 text-sm text-gray-700 font-medium">
            <FileText className="w-5 h-5 mr-2 text-blue-600" /> Or Write Your Blog
          </label>
          <textarea
            value={blogContent}
            onChange={(e) => setBlogContent(e.target.value)}
            placeholder="Write your blog content here..."
            rows={8}
            className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        {/* Submit Button */}
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg mt-4 hover:bg-blue-700 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          {loading ? "Uploading..." : "Submit"}
        </button>
      </Panel>
    </div>
  )
}

export default UploadDocsTab
