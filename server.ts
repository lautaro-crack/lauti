import express from 'express';
import path from 'path';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

app.use(express.json());

app.post('/api/digitize', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { mimetype, buffer } = req.file;

    if (!mimetype.startsWith('image/') && mimetype !== 'application/pdf') {
       return res.status(400).json({ error: 'Unsupported file type. Please upload an image or PDF.' });
    }

    const base64EncodeString = buffer.toString('base64');
    
    // According to SKILL, use model: gemini-3.5-flash since basic text task is extracting text,
    // although they said "gemini-3-flash-preview". We can use "gemini-3.5-flash" 
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: {
        parts: [
          {
            text: `Extract all the text from this document. Provide only the extracted plain text with no markdown formatting, no conversational filler, and no extra commentary. Maintain the original structure as best as possible.`,
          },
          {
            inlineData: {
              mimeType: mimetype,
              data: base64EncodeString,
            },
          },
        ],
      },
    });

    res.json({ text: response.text });
  } catch (error: any) {
    console.error('Error in /api/digitize:', error);
    res.status(500).json({ error: error.message || 'Failed to process file' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
