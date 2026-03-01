
# BeKanjoos - AI Powered Budgeting

Smart budgeting. Real insights. Total control.

## Getting Started

1.  **Firebase Configuration**: Ensure your Firebase project is set up.
2.  **AI Service**: 
    - Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
    - Add it to your `.env` file as `GOOGLE_GENAI_API_KEY`.
3.  **Run Development Server**:
    ```bash
    npm run dev
    ```

## Troubleshooting "AI Service Busy"

The "AI Service is Busy" message occurs when the **Gemini API rate limits** are reached (HTTP 429). This is common on the free tier because BeKanjoos triggers several AI flows simultaneously (Categorization, Patterns, and Insights) to provide immediate feedback upon transaction entry.

**Solution**:
- Ensure you have a valid API key in `.env`.
- Wait 60 seconds and try again.
- Space out your data entries to allow the quota to refresh.
