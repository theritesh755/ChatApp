
import { Request, Router } from "express";
import multer from "multer";
import { cloudinary } from "../config/cloudinary.js";
import { logger } from "../lib/logger.js";

export const uploadRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

// POST: Upload Image
uploadRouter.post(
  "/image-upload",
  upload.single("file"),
  async (req: Request, res, next) => {
    try {
      logger.debug("POST /image-upload - Request received");

      if (!req.file) {
        logger.warn("Image upload rejected: No file provided");

        return res.status(400).json({
          error: "No file provided",
        });
      }

      const file = req.file;

      logger.debug(
        `Image received: Name: ${file.originalname}, Size: ${file.size}, MIME: ${file.mimetype}`
      );

      // Validate MIME type
      if (!file.mimetype.startsWith("image/")) {
        logger.warn(
          `Image upload rejected: Invalid MIME type: ${file.mimetype}`
        );

        return res.status(400).json({
          error: "Only image files are allowed!",
        });
      }

      logger.debug("Starting Cloudinary image upload");

      const result = await new Promise<{
        secure_url: string;
        width: number;
        height: number;
      }>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: "real_time_chat_threads_app",
            resource_type: "image",
          },
          (err, uploaded) => {
            if (err || !uploaded) {
              logger.error("Cloudinary upload failed");
              return reject(err ?? new Error("Image upload failed"));
            }

            resolve({
              secure_url: uploaded.secure_url,
              width: uploaded.width,
              height: uploaded.height,
            });
          }
        );

        uploadStream.end(file.buffer);
      });

      logger.info(
        `Image uploaded successfully. Dimensions: ${result.width}x${result.height}`
      );

      return res.status(200).json({
        url: result.secure_url,
        width: result.width,
        height: result.height,
      });
    } catch (err) {
      logger.error("POST /image-upload - Image upload failed");
      next(err);
    }
  }
);
