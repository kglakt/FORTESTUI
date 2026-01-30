
import { Router } from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = Router();

// Base64 upload handler
router.post("/", (req, res) => {
    try {
        const { image } = req.body;
        if (!image || typeof image !== "string") {
            return res.status(400).json({ error: "No image provided" });
        }

        // naive base64 check: "data:image/png;base64,..."
        const matches = image.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
            return res.status(400).json({ error: "Invalid base64 string" });
        }

        const ext = matches[1];
        const data = matches[2]!;
        const buffer = Buffer.from(data, "base64");

        const filename = `${crypto.randomUUID()}.${ext}`;
        // Ensure we write to the same place we read from
        const UPLOAD_ROOT = path.join(__dirname, "../uploads");
        
        // Ensure directory exists
        if (!fs.existsSync(UPLOAD_ROOT)) {
            fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
        }

        const filePath = path.join(UPLOAD_ROOT, filename);

        fs.writeFileSync(filePath, buffer);

        // Return URL relative to server root (we need to serve "uploads" folder statically)
        return res.json({ url: `/uploads/${filename}` });
    } catch (e) {
        console.error("Upload error:", e);
        return res.status(500).json({ error: "Upload failed" });
    }
});

export default router;
