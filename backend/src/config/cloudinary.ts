import { v2 as cloudinary } from "cloudinary";
import { logger } from "../lib/logger.js";

const {
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
} = process.env;

logger.debug("Initializing Cloudinary configuration");

if (
  !CLOUDINARY_CLOUD_NAME ||
  !CLOUDINARY_API_KEY ||
  !CLOUDINARY_API_SECRET
) {
  logger.error("Cloudinary configuration failed: Missing environment variables");
  throw new Error("Cloudinary environment variables are missing");
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
});

logger.info("Cloudinary configured successfully");

export { cloudinary };