# Scam Swarm AI Backend

This is the multi-agent AI backend for the Scam Swarm fraud detection system. It processes text, URLs, or image uploads through a sequential pipeline of 5 AI agents powered by the Gemini API.

## Setup

1. Make sure you have Node.js installed.
2. Clone this repository and navigate to the `server` directory.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Add your `GEMINI_API_KEY` to the `.env` file.
5. Start the server:
   ```bash
   node server.js
   ```

## API Endpoints

### 1. `POST /api/investigate`
Starts the multi-agent investigation pipeline.

**Input:**
- Multipart form-data with an `image` file OR
- JSON body: `{ "text": "suspicious text here" }` OR
- JSON body: `{ "url": "http://suspicious-link.com" }`

**Response:**
Returns a Server-Sent Events (SSE) stream.
- Event `start`: Returns `caseId`.
- Event `progress`: Returns `agent`, `status`, `finding`.
- Event `complete`: Returns `caseId` and `finalReport` (JSON with all agent outputs).
- Event `error`: Returns error message if pipeline fails.

### 2. `GET /api/report/:caseId/pdf`
Generates a downloadable PDF report for a completed investigation.

**Response:**
Returns the PDF file as an attachment.
