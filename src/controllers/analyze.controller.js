import { pool } from "../Db/index.js";
import { validateFileType } from "../utils/fileValidation.js";
import { extractTextFromFile } from "../services/document.service.js";
import { analyzeDocumentWithAI } from "../services/ai.service.js";

export const analyzeDocument = async (req, res) => {
  const client = await pool.connect();

  try {
    const file = req.file;
    const { instructions } = req.body;

    console.log("FILE:", file?.originalname);
    console.log("INSTRUCTIONS:", instructions);

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    if (!validateFileType(file)) {
      return res.status(400).json({
        success: false,
        message: "Invalid file type",
      });
    }

    await client.query("BEGIN");

    // 1️⃣ Insert document
    const docResult = await client.query(
      `
      INSERT INTO documents (file_name)
      VALUES ($1)
      RETURNING id
      `,
      [file.originalname]
    );
    const documentId = docResult.rows[0].id;

    // 2️⃣ Insert chat (processing)
    const chatResult = await client.query(
      `
      INSERT INTO chats (document_id, file_name, instructions, status)
      VALUES ($1, $2, $3, 'processing')
      RETURNING id
      `,
      [documentId, file.originalname, instructions || null]
    );
    const chatId = chatResult.rows[0].id;

    // 3️⃣ Extract text
    const extractedText = await extractTextFromFile(file);

    if (!extractedText || extractedText.length < 50) {
      throw new Error("Unable to extract meaningful text");
    }

    // 4️⃣ Run AI (THIS RETURNS THE JSON OBJECT)
    const aiResult = await analyzeDocumentWithAI(
      extractedText,
      instructions
    );

    // 5️⃣ Save AI result to DB
    await client.query(
      `
      UPDATE chats
      SET ai_result = $1,
          status = 'completed',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      `,
      [JSON.stringify(aiResult), chatId]
    );

    await client.query("COMMIT");

    // ✅ 6️⃣ RETURN AI RESULT EXPLICITLY
    return res.status(200).json({
      success: true,
      data: {
        documentId,
        chatId,
        aiResult, // 🔥 THIS WAS MISSING OR WRONG BEFORE
        meta: {
          fileName: file.originalname,
          size: file.size,
        },
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Document analysis error:", error);

    return res.status(500).json({
      success: false,
      message: "Document analysis failed",
    });
  } finally {
    client.release();
  }
};
