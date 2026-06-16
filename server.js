// server.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const PDFExtract = require('pdf.js-extract').PDFExtract;

const app = express();
const PORT = 3000;

const uploadsDir = path.join(__dirname, 'uploads');
const extractedDir = path.join(__dirname, 'extracted');

if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(extractedDir)) fs.mkdirSync(extractedDir, { recursive: true });

app.use(express.static('public'));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') cb(null, true);
        else cb(new Error('Only PDF files are allowed!'), false);
    },
    limits: { fileSize: 50 * 1024 * 1024 }
});

app.post('/extract', upload.single('pdf'), async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ error: "No file uploaded" });

        const pdfPath = req.file.path;
        const outputDir = path.join(extractedDir, Date.now().toString());
        fs.mkdirSync(outputDir, { recursive: true });

        console.log(`📄 Processing: ${req.file.originalname}`);

        const pdfExtract = new PDFExtract();
        const data = await pdfExtract.extract(pdfPath, { includeImages: true });

        let imageCount = 0;
        const imageFiles = [];

        // Extract all images from all pages
        data.pages.forEach((page, pageIndex) => {
            if (page.images && page.images.length > 0) {
                page.images.forEach((img, imgIndex) => {
                    if (img.data) {
                        const filename = `page_${pageIndex + 1}_img_${String(imgIndex + 1).padStart(2, '0')}.png`;
                        const filePath = path.join(outputDir, filename);

                        fs.writeFileSync(filePath, img.data);
                        imageFiles.push(filename);
                        imageCount++;
                    }
                });
            }
        });

        res.json({
            success: true,
            message: `Successfully extracted ${imageCount} images`,
            folder: path.basename(outputDir),
            images: imageFiles
        });

    } catch (error) {
        console.error("Extraction error:", error);
        res.status(500).json({
            error: "Failed to extract images. The PDF might be scanned or protected."
        });
    }
});

app.listen(PORT, () => {
    console.log(`✅ Server running at http://localhost:${PORT}`);
});