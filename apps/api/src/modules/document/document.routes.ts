import { Router } from "express";
import multer from "multer";
import { askDocumentController, searchDocumentController, uploadDocumentController } from "./document.controller.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  },
});

const documentRouter = Router();

documentRouter.post("/upload", upload.single("file"), uploadDocumentController);
documentRouter.post("/search", searchDocumentController);
documentRouter.post("/ask", askDocumentController);
export default documentRouter;