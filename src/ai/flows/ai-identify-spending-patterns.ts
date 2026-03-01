
'use server';
/**
 * @fileOverview This file implements a Genkit flow for identifying spending patterns and overspending.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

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
  patternDescription: z.string().describe('Describe the behavior. Example: "You spent 10% more on food than last month".'),
  isWarning: z.boolean().describe('Whether this is a negative overspending warning.'),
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

Identify significant spending changes. If previous data exists, calculate percentage changes. 
Example Insight: "You're spending 15% more on Dining Out than last month."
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
      const isQuotaError = error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED');
      return {
        insights: [],
        error: isQuotaError 
          ? "AI Quota Limit: The analysis service is currently refreshing due to high volume. Please wait a minute." 
          : (error.message || "Failed to identify spending patterns")
      };
    }
  }
);
