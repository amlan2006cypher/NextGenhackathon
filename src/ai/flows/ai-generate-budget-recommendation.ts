
'use server';
/**
 * @fileOverview An AI agent for generating personalized monthly budget recommendations.
 *
 * - generateBudgetRecommendation - A function that handles the budget recommendation process.
 * - GenerateBudgetRecommendationInput - The input type for the generateBudgetRecommendation function.
 * - GenerateBudgetRecommendationOutput - The return type for the generateBudgetRecommendation function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { gemini15Flash } from '@genkit-ai/google-genai';

const GenerateBudgetRecommendationInputSchema = z.object({
  transactions: z.array(
    z.object({
      id: z.string().describe('Unique identifier for the transaction.'),
      amount: z.number().describe('The amount of the transaction.'),
      category: z.string().describe('The categorized spending area (e.g., Food, Transport, Utilities).'),
      description: z.string().describe('A brief description of the transaction.'),
      date: z.string().describe('The date of the transaction in ISO format (e.g., "2023-10-27T10:00:00Z").'),
    })
  ).describe('A list of the user\'s past categorized transactions.'),
  overspendingPatterns: z.string().optional().describe('Detected overspending patterns or unusual expenditures. If none, an empty string or not provided.'),
});
export type GenerateBudgetRecommendationInput = z.infer<typeof GenerateBudgetRecommendationInputSchema>;

const GenerateBudgetRecommendationOutputSchema = z.object({
  monthlyBudgetRecommendations: z.array(
    z.object({
      category: z.string().describe('The spending category (e.g., Food, Transport, Utilities).'),
      recommendedAmount: z.number().describe('The recommended monthly budget amount for this category.'),
      rationale: z.string().describe('A brief explanation for the recommended amount for this category.'),
    })
  ).describe('A list of personalized monthly budget recommendations per category.'),
  overallSummary: z.string().describe('An overall summary and actionable advice based on the budget recommendations.'),
  error: z.string().optional().describe('Error message if recommendation generation failed.'),
});
export type GenerateBudgetRecommendationOutput = z.infer<typeof GenerateBudgetRecommendationOutputSchema>;

export async function generateBudgetRecommendation(input: GenerateBudgetRecommendationInput): Promise<GenerateBudgetRecommendationOutput> {
  return aiGenerateBudgetRecommendationFlow(input);
}

const generateBudgetRecommendationPrompt = ai.definePrompt({
  name: 'generateBudgetRecommendationPrompt',
  model: gemini15Flash,
  input: { schema: GenerateBudgetRecommendationInputSchema },
  output: { schema: GenerateBudgetRecommendationOutputSchema },
  prompt: `You are an intelligent financial advisor named BeKanjoos, specialized in creating personalized monthly budget recommendations.

Analyze the user's past categorized transactions and any identified overspending patterns to provide a detailed monthly budget recommendation.

Consider the following data:

### Past Transactions:
{{#each transactions}}
  - Date: {{{date}}}, Category: {{{category}}}, Amount: {{{amount}}}, Description: {{{description}}}
{{/each}}

### Overspending Patterns (if any):
{{#if overspendingPatterns}}
  {{{overspendingPatterns}}}
{{else}}
  No specific overspending patterns detected.
{{/if}}

Based on this information, generate a personalized monthly budget recommendation. For each category, provide a recommended monthly amount and a brief rationale explaining why that amount is recommended. Also, provide an overall summary with actionable advice to help the user plan their finances effectively.

Your output MUST be a JSON object conforming to the following schema:
${JSON.stringify(GenerateBudgetRecommendationOutputSchema.baseType, null, 2)}

`,
});

const aiGenerateBudgetRecommendationFlow = ai.defineFlow(
  {
    name: 'aiGenerateBudgetRecommendationFlow',
    inputSchema: GenerateBudgetRecommendationInputSchema,
    outputSchema: GenerateBudgetRecommendationOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await generateBudgetRecommendationPrompt(input);
      return output!;
    } catch (error: any) {
      const isQuotaError = error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED');
      return {
        monthlyBudgetRecommendations: [],
        overallSummary: "We couldn't generate recommendations right now due to high demand. Please try again in a few minutes.",
        error: isQuotaError 
          ? "AI service is currently at capacity. Please try again soon." 
          : (error.message || "Failed to generate recommendations")
      };
    }
  }
);
