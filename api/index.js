import express from 'express';
import cors from 'cors';
import { VertexAI } from '@google-cloud/vertexai';
import fs from 'fs';

// 1. The Serverless Secure Vault Trick
// Vercel will inject your JSON string from environment variables, and we write it to the temp drive.
if (process.env.GCP_CREDENTIALS) {
  fs.writeFileSync('/tmp/gcp-key.json', process.env.GCP_CREDENTIALS);
  process.env.GOOGLE_APPLICATION_CREDENTIALS = '/tmp/gcp-key.json';
}

const app = express();
app.use(cors());
app.use(express.json());

// 2. The Evaluation Endpoint
app.post('/api/evaluate', async (req, res) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: "No React code provided." });

    console.log("Connecting to Google Cloud Vertex AI...");
    
    const vertex_ai = new VertexAI({ project: process.env.GCP_PROJECT_ID, location: "us-central1" });
    const aiModel = vertex_ai.preview.getGenerativeModel({
      model: "gemini-1.5-flash-001",
      generationConfig: { maxOutputTokens: 1024, temperature: 0.2 }
    });

    const prompt = `You are a strict Green Software Engineering expert. Analyze the following React code for energy efficiency, unnecessary re-renders, and mobile battery drain. Provide a short, bulleted performance report and the optimized code.\n\nCode:\n${code}`;
    
    const result = await aiModel.generateContent(prompt);
    const responseText = result.response.candidates[0].content.parts[0].text;

    res.status(200).json({ report: responseText });
  } catch (error) {
    console.error("Evaluation Error:", error);
    res.status(500).json({ error: error.message });
  }
});

export default app;