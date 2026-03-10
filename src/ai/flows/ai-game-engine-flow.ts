
'use server';
/**
 * @fileOverview AI Game Content Generator
 * Generates dynamic transactions and scenarios for mini-games.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { gemini15Flash } from '@genkit-ai/google-genai';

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

const categorizationPrompt = ai.definePrompt({
  name: 'genCategorizationGame',
  model: gemini15Flash,
  input: { schema: z.any() },
  output: { schema: CategorizationGameSchema },
  prompt: `Generate 5 realistic financial transactions for a mini-game. 
  Each transaction should have a clear category (Groceries, Dining Out, Utilities, Transportation, Shopping).
  Provide 4 category options for each transaction, one being correct.`
});

const budgetScenarioPrompt = ai.definePrompt({
  name: 'genBudgetScenario',
  model: gemini15Flash,
  input: { schema: z.any() },
  output: { schema: BudgetDecisionGameSchema },
  prompt: `Generate a short "What would you do?" financial scenario for a user trying to save money.
  The tone should be playful but educational.
  Provide 3 options: One "Be Kanjoos" (smart saving), one "Impulsive", and one "Average".`
});

export async function generateCategorizationGame() {
  try {
    const { output } = await categorizationPrompt({});
    if (!output || !output.transactions) throw new Error("Invalid AI output");
    return output;
  } catch (error) {
    console.error("AI Game Generation Error:", error);
    // Fallback data if AI is busy
    return {
      transactions: [
        { description: "Starbucks Coffee", amount: 450, correctCategory: "Dining Out", options: ["Dining Out", "Groceries", "Utilities", "Shopping"] },
        { description: "Amazon Prime Subscription", amount: 1499, correctCategory: "Shopping", options: ["Shopping", "Travel", "Healthcare", "Education"] },
        { description: "Weekly Grocery Haul", amount: 2500, correctCategory: "Groceries", options: ["Groceries", "Dining Out", "Transportation", "Shopping"] },
        { description: "Uber Ride to Office", amount: 350, correctCategory: "Transportation", options: ["Transportation", "Utilities", "Shopping", "Entertainment"] },
        { description: "Netflix Monthly Plan", amount: 649, correctCategory: "Shopping", options: ["Shopping", "Dining Out", "Entertainment", "Groceries"] }
      ]
    };
  }
}

export async function generateBudgetScenario() {
  try {
    const { output } = await budgetScenarioPrompt({});
    if (!output || !output.options) throw new Error("Invalid AI output");
    return output;
  } catch (error) {
    console.error("AI Scenario Generation Error:", error);
    // Fallback data if AI is busy
    return {
      scenario: "You see a limited edition sneaker drop for ₹12,000, but your monthly budget only has ₹5,000 left. What's your move?",
      options: [
        { text: "Skip the drop and save the money for your emergency fund.", isBestChoice: true, impactText: "Excellent discipline! Your future self will thank you.", xpReward: 100 },
        { text: "Buy them anyway using your credit card.", isBestChoice: false, impactText: "Impulse buying often leads to high-interest debt.", xpReward: 20 },
        { text: "Look for a similar but cheaper alternative.", isBestChoice: false, impactText: "A fair compromise, but still an unplanned expense.", xpReward: 50 }
      ]
    };
  }
}
