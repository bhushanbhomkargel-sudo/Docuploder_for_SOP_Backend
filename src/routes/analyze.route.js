import express from 'express';
import upload from "../middlewares/upload.middleware.js";
import { analyzeDocument } from "../controllers/analyze.controller.js";

const router = express.Router();


router.post("/analyze", upload.single("file"), analyzeDocument);

export default router;
