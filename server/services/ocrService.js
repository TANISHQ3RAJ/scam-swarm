const Tesseract = require('tesseract.js');
const fs = require('fs');

/**
 * Extracts text from an image file using Tesseract.js
 * 
 * @param {string} imagePath - Path to the image file
 * @returns {Promise<string>} The extracted text
 */
async function extractTextFromImage(imagePath) {
  try {
    // We use the default eng language. In a real scenario, this might download the worker/data on first run.
    const worker = await Tesseract.createWorker('eng');
    const { data: { text } } = await worker.recognize(imagePath);
    await worker.terminate();
    
    // Clean up the uploaded image from temp storage after extraction
    fs.unlink(imagePath, (err) => {
      if (err) console.error(`Failed to delete temp image at ${imagePath}:`, err);
    });

    return text.trim();
  } catch (error) {
    console.error("OCR Service Error:", error);
    throw new Error("Failed to extract text from image using OCR.");
  }
}

module.exports = {
  extractTextFromImage
};
