'use server';
/**
 * @fileOverview This file implements a Genkit flow for identifying spending patterns and overspending.
 *
 * - aiIdentifySpendingPatterns - A function that analyzes categorized transactions to detect spending patterns.
 * - IdentifySpendingPatternsInput - The input type for the aiIdentifySpendingPatterns function.
 * - IdentifySpendingPatternsOutput - The return type for the aiIdentifySpendingPatterns function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const IdentifySpendingPatternsInputSchema = z.object({
  transactions: z.array(z.object({
    id: z.string().optional().describe('Unique identifier for the transaction.'),
    category: z.string().describe('The category of the transaction (e.g., Groceries, Entertainment, Utilities).'),
    amount: z.number().describe('The amount of the transaction.'),
    date: z.string().describe('The date of the transaction in YYYY-MM-DD format.'),
  })).describe('A list of categorized transactions for analysis.'),
  previousSpendingSummary: z.array(z.object({
    category: z.string().describe('The category name.'),
    amount: z.number().describe('The total spending in this category for a previous period.'),
  })).optional().describe('Optional: A summary of spending in categories from a previous period for comparison.'),
});
export type IdentifySpendingPatternsInput = z.infer<typeof IdentifySpendingPatternsInputSchema>;

const SpendingPatternInsightSchema = z.object({
  category: z.string().optional().describe('The category associated with the spending pattern, if applicable.'),
  patternDescription: z.string().describe('Describe the specific spending behavior (e.g., "Increased spending on dining out", "Frequent small impulse purchases").'),
  recommendation: z.string().describe('Provide a clear, actionable suggestion (e.g., "Consider meal planning to reduce restaurant visits", "Set a weekly budget for discretionary items").'),
});

const IdentifySpendingPatternsOutputSchema = z.object({
  insights: z.array(SpendingPatternInsightSchema).describe('A list of detected spending patterns and recommendations.'),
});
export type IdentifySpendingPatternsOutput = z.infer<typeof IdentifySpendingPatternsOutputSchema>;

export async function aiIdentifySpendingPatterns(
  input: IdentifySpendingPatternsInput
): Promise<IdentifySpendingPatternsOutput> {
  return identifySpendingPatternsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'identifySpendingPatternsPrompt',
  input: { schema: IdentifySpendingPatternsInputSchema },
  output: { schema: IdentifySpendingPatternsOutputSchema },
  prompt: `You are an AI financial analyst specializing in expense categorization and budget planning. Your task is to analyze a user's recent transactions and identify any significant spending increases or overspending patterns. For each identified pattern, provide a brief, actionable insight and recommendation.

Consider the following transactions:
{{#each transactions}}
- Category: {{{category}}}, Amount: {{{amount}}}, Date: {{{date}}}
{{/each}}

{{#if previousSpendingSummary}}
Here is a summary of spending in previous periods for comparison:
{{#each previousSpendingSummary}}
- Category: {{{category}}}, Amount: {{{amount}}}
{{/each}}
{{/if}}

Based on the provided transactions and optionally the previous spending summary, identify specific categories where spending has significantly increased or where overspending patterns are evident. For each pattern, formulate a concise description and a practical recommendation.

Ensure your analysis includes:
1.  Identification of categories with notable spending spikes or sustained high expenditure.
2.  Comparison with previous spending (if available) to highlight increases.
3.  Suggestions for how the user might adjust their spending or habits in those specific areas.

Return your insights in a structured JSON format, as described by the output schema.`,
});

const identifySpendingPatternsFlow = ai.defineFlow(
  {
    name: 'identifySpendingPatternsFlow',
    inputSchema: IdentifySpendingPatternsInputSchema,
    outputSchema: IdentifySpendingPatternsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
