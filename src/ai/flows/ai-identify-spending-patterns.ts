
'use server';
/**
 * @fileOverview This file implements a Genkit flow for identifying spending patterns and overspending.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { gemini15Flash } from '@genkit-ai/google-genai';

const IdentifySpendingPatternsInputSchema = z.object({
  transactions: z.array(z.object({
    id: z.string().optional().describe('Unique identifier for the transaction.'),
    category: z.string().describe('The category of the transaction (e.g., Groceries, Entertainment, Utilities).'),
    amount: z.number().describe('The amount of the transaction.'),
    date: z.string().describe('The date of the transaction in YYYY-MM-DD format.'),
  })).describe('A list of categorized transactions for the current period.'),
  previousSpendingSummary: z.array(z.object({
    category: z.string().describe('The category name.'),
    amount: z.number().describe('The total spending in this category for the previous month/period.'),
  })).optional().describe('A summary of spending in categories from the previous period for historical comparison.'),
});
export type IdentifySpendingPatternsInput = z.infer<typeof IdentifySpendingPatternsInputSchema>;

const SpendingPatternInsightSchema = z.object({
  category: z.string().optional().describe('The category associated with the spending pattern.'),
  patternDescription: z.string().describe('Describe the behavior.'),
  isWarning: z.boolean().describe('Whether this is a negative overspending warning.'),
  severity: z.enum(['low', 'medium', 'high']).describe('The priority of the insight.'),
  recommendation: z.string().describe('Actionable suggestion.'),
});

const IdentifySpendingPatternsOutputSchema = z.object({
  insights: z.array(SpendingPatternInsightSchema).describe('A list of detected spending patterns.'),
  error: z.string().optional().describe('An error message if pattern detection failed.'),
});
export type IdentifySpendingPatternsOutput = z.infer<typeof IdentifySpendingPatternsOutputSchema>;

export async function aiIdentifySpendingPatterns(
  input: IdentifySpendingPatternsInput
): Promise<IdentifySpendingPatternsOutput> {
  return identifySpendingPatternsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'identifySpendingPatternsPrompt',
  model: gemini15Flash,
  input: { schema: IdentifySpendingPatternsInputSchema },
  output: { schema: IdentifySpendingPatternsOutputSchema },
  prompt: `You are BeKanjoos AI, a proactive financial coach. Analyze current spending and detect overspending warnings. 

Current Transactions:
{{#each transactions}}
- Category: {{{category}}}, Amount: ₹{{{amount}}}, Date: {{{date}}}
{{/each}}

{{#if previousSpendingSummary}}
Historical Data (Previous Month):
{{#each previousSpendingSummary}}
- Category: {{{category}}}, Total Spent: ₹{{{amount}}}
{{/each}}
{{/if}}

Identify significant spending changes. Assign a severity: 
- 'high': Critical overspending (e.g., category budget exceeded or 50%+ jump from last month).
- 'medium': Noticeable trend (e.g., 20-49% increase).
- 'low': General insight or small change.

Focus on spotting patterns that help users save money.`,
});

const identifySpendingPatternsFlow = ai.defineFlow(
  {
    name: 'identifySpendingPatternsFlow',
    inputSchema: IdentifySpendingPatternsInputSchema,
    outputSchema: IdentifySpendingPatternsOutputSchema,
  },
  async (input) => {
    try {
      const { output } = await prompt(input);
      return output!;
    } catch (error: any) {
      return {
        insights: [],
        error: error.message || "Failed to identify spending patterns"
      };
    }
  }
);
