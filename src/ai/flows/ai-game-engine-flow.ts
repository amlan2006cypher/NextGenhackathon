
'use server';
/**
 * @fileOverview AI Game Content Generator
 * Generates dynamic transactions and scenarios for mini-games.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GameContentInputSchema = z.object({
  gameType: z.enum(['categorization', 'budget-decision']),
  difficulty: z.number().min(1).max(5).default(1),
});

const CategorizationGameSchema = z.object({
  transactions: z.array(z.object({
    description: z.string(),
    amount: z.number(),
    correctCategory: z.string(),
    options: z.array(z.string()),
  }))
});

const BudgetDecisionGameSchema = z.object({
  scenario: z.string(),
  options: z.array(z.object({
    text: z.string(),
    isBestChoice: z.boolean(),
    impactText: z.string(),
    xpReward: z.number()
  }))
});

export async function generateCategorizationGame() {
  const prompt = ai.definePrompt({
    name: 'genCategorizationGame',
    input: { schema: z.any() },
    output: { schema: CategorizationGameSchema },
    prompt: `Generate 5 realistic financial transactions for a mini-game. 
    Each transaction should have a clear category (Groceries, Dining Out, Utilities, Transportation, Shopping).
    Provide 4 category options for each transaction, one being correct.`
  });

  const { output } = await prompt({});
  return output!;
}

export async function generateBudgetScenario() {
  const prompt = ai.definePrompt({
    name: 'genBudgetScenario',
    input: { schema: z.any() },
    output: { schema: BudgetDecisionGameSchema },
    prompt: `Generate a short "What would you do?" financial scenario for a user trying to save money.
    The tone should be playful but educational.
    Provide 3 options: One "Be Kanjoos" (smart saving), one "Impulsive", and one "Average".`
  });

  const { output } = await prompt({});
  return output!;
}
