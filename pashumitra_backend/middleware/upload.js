const multer = require("multer");

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const PDF_TYPES = ["application/pdf"];

const make = (allowed, maxMB, files) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMB * 1024 * 1024, files },
    fileFilter: (req, file, cb) => {
      if (allowed.includes(file.mimetype)) return cb(null, true);
      const err = new Error("Unsupported file type");
      err.status = 400;
      cb(err);
    },
  });

// Doctor posts: up to 5 images/videos, 25MB each
exports.postUpload = make([...IMAGE_TYPES, ...VIDEO_TYPES], 25, 5);
// Doctor awareness documents: image / video / pdf, 25MB
exports.docUpload = make([...IMAGE_TYPES, ...VIDEO_TYPES, ...PDF_TYPES], 25, 1);
// Verification documents: image / pdf, 10MB
exports.verificationUpload = make([...IMAGE_TYPES, ...PDF_TYPES], 10, 1);
