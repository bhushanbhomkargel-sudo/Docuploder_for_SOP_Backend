import { pool } from "../Db/index.js";

/**
 * GET ALL CHATS (for sidebar)
 */
export const getChats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        chats.id,
        documents.file_name,
        chats.status,
        chats.created_at
      FROM chats
      JOIN documents ON documents.id = chats.document_id
      ORDER BY chats.created_at DESC
    `);

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Get chats error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch chats",
    });
  }
};

/**
 * GET SINGLE CHAT BY ID
 */
export const getChatById = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `
      SELECT ai_result, status
      FROM chats
      WHERE id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Chat not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("Get chat by id error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch chat",
    });
  }
};
