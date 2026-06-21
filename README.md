# Scam Swarm AI 🐝🔍

**Scam Swarm AI** is an advanced, multi-agent artificial intelligence dashboard designed to investigate, analyze, and verify potential digital fraud. It acts as an automated cybercrime investigation team, scrutinizing suspicious text messages, emails, and URLs to protect users from scams, phishing, and fraudulent activities.

![Scam Swarm Dashboard](scam_swarm_landing_page/screen.png)

## 🌟 Key Features

- **Multi-Agent Architecture**: Uses a swarm of specialized AI agents working together:
  - 🕵️ **Collector Agent**: Extracts structured entities (URLs, emails, phones, UPI, Bank Refs).
  - 🧠 **Analyzer Agent**: Contextualizes the text for psychological manipulation and scam indicators.
  - 🌐 **Verifier Agent**: Checks domain structure, TLS/SSL hints, and typosquatting.
  - 📂 **Evidence Agent**: Compiles findings into a solid timeline and evidence ledger.
  - ⚖️ **Reporter Agent**: Calculates a final risk score and renders a definitive verdict.
- **Serverless Ready**: Fully optimized to run on Netlify Serverless Functions, ensuring zero maintenance and high scalability.
- **Automated Report Generation**: Generates downloadable PDF reports detailing the risk score, evidence, and a drafted cybercrime complaint.
- **Sleek Interface**: A stunning, cyberpunk-inspired glowing dashboard that shows live AI investigation progress in real time.

## 🚀 Live Demo & Deployment

This project is configured to be deployed effortlessly on **Netlify**.

1. Fork or clone this repository.
2. Go to [Netlify](https://app.netlify.com/) and create a new site from your repository.
3. In your Netlify Site Settings, add the following Environment Variable:
   - `OPENROUTER_API_KEY`: Your OpenRouter API key (uses `gpt-4o-mini` by default).
4. Deploy! Netlify will automatically use the `netlify.toml` file to route `/api/*` to the serverless functions.

## 💻 Local Development

To run the application locally using Netlify CLI:

### 1. Install Dependencies
Make sure you have Node.js installed, then install the root dependencies required for the serverless functions:
```bash
npm install
```

### 2. Set Environment Variables
Create a `.env` file in the root directory (this file is ignored by Git):
```env
OPENROUTER_API_KEY=your_api_key_here
```

### 3. Start the Dev Server
Install the Netlify CLI globally if you haven't already:
```bash
npm install -g netlify-cli
```
Run the local dev server:
```bash
netlify dev
```
The application will be accessible at `http://localhost:8888`.

## 📂 Project Structure

```
.
├── frontend/                 # Static frontend files (HTML, CSS, JS)
│   ├── app.js                # Frontend logic & animation
│   ├── index.html            # Main dashboard UI
│   └── style.css             # Cyberpunk styling (inline or separate)
├── netlify/
│   └── functions/
│       ├── investigate.js    # AI Swarm serverless function
│       └── report.js         # PDF Generation serverless function
├── netlify.toml              # Netlify routing & build configuration
├── package.json              # Root dependencies (pdf-lib, etc.)
└── README.md                 # You are here!
```

## 🛡️ Fallback Mode
If no `OPENROUTER_API_KEY` is provided, the dashboard will automatically fall back to a sophisticated **Mock Heuristics Engine**. It will still analyze URLs and text for known red flags (like typosquatting and OTP requests) using regex and rule-based logic!

## 📜 License
This project is open-source and available under the MIT License.
