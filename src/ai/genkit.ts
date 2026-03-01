
import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * Genkit initialization.
 * Configures the Genkit instance with the Google AI plugin.
 */
export const ai = genkit({
  plugins: [
    googleAI(),
  ],
});
