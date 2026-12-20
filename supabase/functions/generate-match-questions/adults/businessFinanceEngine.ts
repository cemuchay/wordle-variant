// Adult-Friendly High-Retention Topic #5: Money, Business & Brands (`business_finance`)
// Procedural mental money math (Rule of 72, ROI, margin), stock tickers, founders, personal finance & economics!

import {
   finalizeChoices,
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

export type BusinessFinanceArchetype =
   | "biz_money_math"
   | "biz_stock_tickers"
   | "biz_founders_stories"
   | "biz_personal_finance"
   | "biz_economics";

const bizMoneyMathSpec: ArchetypeSpec<"biz_money_math"> = {
   id: "biz_money_math",
   weight: 1.05,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 3);

      if (mode === 0) {
         // Rule of 72 doubling years!
         const rates = tier <= 2 ? [6, 8, 9, 12] : [4, 6, 8, 9, 12, 18];
         const r = pick(rates, rng);
         const years = Math.round(72 / r);
         const ans = `~${years} years`;
         const traps = seededShuffle(
            [years * 2, Math.max(2, Math.round(years / 2)), years + 4, Math.max(2, years - 3), r],
            rng,
         )
            .filter((v) => v !== years)
            .map((v) => `~${v} years`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Using the "Rule of 72", roughly how many years does money take to DOUBLE at ${r}% annual compound return?`,
            choices,
            answer: ans,
            explanation: `Rule of 72: 72 ÷ ${r}% ≈ ${years} years to double your investment!`,
            conceptKey: `biz_r72_${r}`,
         };
      }

      if (mode === 1) {
         // Simple ROI / Profit Margin percentage
         const cost = pick([50, 100, 200, 400, 500], rng);
         const pct = pick([10, 20, 25, 50, 100], rng);
         const sell = cost + (cost * pct) / 100;
         const ans = `${pct}%`;
         const traps = seededShuffle([pct + 10, Math.max(5, pct - 10), pct * 2, Math.round(pct / 2), 15, 40], rng)
            .filter((v) => v !== pct)
            .map((v) => `${v}%`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `You buy shares for ${cost} and sell them for ${sell}. What is your Return on Investment (ROI)?`,
            choices,
            answer: ans,
            explanation: `Profit = ${sell - cost}; ROI = (${sell - cost} ÷ ${cost}) × 100 = ${pct}%.`,
            conceptKey: `biz_roi_${cost}_${pct}`,
         };
      }

      // Annual interest earnings
      const principal = pick([1000, 2000, 5000, 10000], rng);
      const rate = pick([5, 10, 8, 12], rng);
      const earned = (principal * rate) / 100;
      const ans = earned.toLocaleString("en-US");
      const traps = seededShuffle(
         [earned * 2, Math.round(earned / 2), earned * 10, principal + earned, earned + 100],
         rng,
      )
         .filter((v) => v !== earned && v > 0)
         .map((v) => v.toLocaleString("en-US"));
      const choices = finalizeChoices(ans, traps, rng);
      if (!choices) return null;
      return {
         prompt: `A savings account pays ${rate}% simple annual interest. How much interest does ${principal.toLocaleString("en-US")} earn in 1 year?`,
         choices,
         answer: ans,
         explanation: `${rate}% of ${principal.toLocaleString("en-US")} = ${ans} earned in year 1.`,
         conceptKey: `biz_int_${principal}_${rate}`,
      };
   },
};

const TICKERS: readonly { ticker: string; company: string; sector: string; tier: ProceduralTier }[] = [
   { ticker: "AAPL", company: "Apple", sector: "Consumer Tech", tier: 1 },
   { ticker: "MSFT", company: "Microsoft", sector: "Cloud & Software", tier: 1 },
   { ticker: "AMZN", company: "Amazon", sector: "E-Commerce & AWS", tier: 1 },
   { ticker: "GOOGL", company: "Alphabet (Google)", sector: "Search & AI", tier: 1 },
   { ticker: "TSLA", company: "Tesla", sector: "EVs & Energy", tier: 1 },
   { ticker: "NVDA", company: "NVIDIA", sector: "AI Chips & GPUs", tier: 1 },
   { ticker: "META", company: "Meta Platforms", sector: "Social Media", tier: 1 },
   { ticker: "NFLX", company: "Netflix", sector: "Streaming", tier: 1 },
   { ticker: "NKE", company: "Nike", sector: "Sportswear", tier: 1 },
   { ticker: "KO", company: "The Coca-Cola Company", sector: "Beverages", tier: 1 },
   { ticker: "MCD", company: "McDonald's", sector: "Fast Food", tier: 1 },
   { ticker: "DIS", company: "Walt Disney", sector: "Entertainment", tier: 1 },
   { ticker: "V", company: "Visa", sector: "Global Payments", tier: 2 },
   { ticker: "SBUX", company: "Starbucks", sector: "Coffeehouses", tier: 2 },
   { ticker: "JPM", company: "JPMorgan Chase", sector: "Banking", tier: 2 },
   { ticker: "BRK.B", company: "Berkshire Hathaway", sector: "Warren Buffett's Conglomerate", tier: 3 },
];

const bizStockTickersSpec: ArchetypeSpec<"biz_stock_tickers"> = {
   id: "biz_stock_tickers",
   weight: 1.0,
   generate(tier, rng) {
      const pool = TICKERS.filter((t) => t.tier <= Math.max(2, tier));
      const target = pick(pool, rng);
      const traps = seededShuffle(TICKERS.filter((t) => t.ticker !== target.ticker), rng)
         .slice(0, 3)
         .map((t) => t.company);
      const choices = finalizeChoices(target.company, traps, rng);
      if (!choices) return null;
      return {
         prompt: `Which public company trades under the stock ticker \`${target.ticker}\`?`,
         choices,
         answer: target.company,
         explanation: `\`${target.ticker}\` is ${target.company} (${target.sector}).`,
         conceptKey: `biz_ticker_${target.ticker}`,
      };
   },
};

const FOUNDERS_STORIES: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which Nigerian industrialist founded the Dangote Group (Africa's largest cement & refinery conglomerate)?", answer: "Aliko Dangote", traps: ["Tony Elumelu", "Mike Adenuga", "Femi Otedola"], note: "Aliko Dangote started trading commodities in 1977 with a loan from his uncle and built an African industrial giant!", key: "bf_dangote" },
   { tier: 1, prompt: "Which famous investor, known as the 'Oracle of Omaha', leads Berkshire Hathaway?", answer: "Warren Buffett", traps: ["Ray Dalio", "Charlie Munger", "Jamie Dimon"], note: "Warren Buffett bought his very first stock at age 11 and champions long-term value investing!", key: "bf_buffett" },
   { tier: 1, prompt: "Which global giant started in Jeff Bezos's garage in 1994 as an online BOOKSTORE?", answer: "Amazon", traps: ["eBay", "Shopify", "Alibaba"], note: "Bezos picked books first because millions of titles existed — far more than any physical store could stock!", key: "bf_amazon" },
   { tier: 1, prompt: "Which company originally started as a DVD-by-mail rental service before inventing modern streaming?", answer: "Netflix", traps: ["Hulu", "YouTube", "Spotify"], note: "Reed Hastings and Marc Randolph launched Netflix in 1997 — and once offered to sell it to Blockbuster for $50M!", key: "bf_netflix" },
   { tier: 2, prompt: "Who co-founded NVIDIA (1993) and is famous for wearing a black leather jacket on stage?", answer: "Jensen Huang", traps: ["Tim Cook", "Satya Nadella", "Lisa Su"], note: "Under Jensen Huang, NVIDIA's GPUs evolved from 3D gaming cards into the engine of global AI!", key: "bf_jensen" },
   { tier: 2, prompt: "Which Nigerian fintech co-founded by Shola Akinlade and Ezra Olubi was acquired by Stripe in 2020?", answer: "Paystack", traps: ["Flutterwave", "Interswitch", "Kuda"], note: "Stripe acquired Paystack for over $200 million — a landmark moment for African tech startups!", key: "bf_paystack" },
   { tier: 2, prompt: "Who co-founded Canva in Australia, turning graphic design into a $25B+ everyday tool?", answer: "Melanie Perkins", traps: ["Whitney Wolfe Herd", "Sara Blakely", "Susan Wojcicki"], note: "Melanie Perkins pitched over 100 investors who said no before Canva became a global design powerhouse!", key: "bf_canva" },
   { tier: 3, prompt: "Which Nigerian entrepreneur and Heirs Holdings chairman champions 'Africapitalism'?", answer: "Tony Elumelu", traps: ["Aliko Dangote", "Strive Masiyiwa", "Jim Ovia"], note: "The Tony Elumelu Foundation has funded and mentored tens of thousands of young African entrepreneurs!", key: "bf_elumelu" },
];

const bizFoundersStoriesSpec: ArchetypeSpec<"biz_founders_stories"> = {
   id: "biz_founders_stories",
   weight: 1.0,
   generate(tier, rng) {
      const eligible = FOUNDERS_STORIES.filter((f) => f.tier <= tier);
      const item = pick(eligible.length ? eligible : FOUNDERS_STORIES, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

const PERSONAL_FINANCE: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "What does `Net Worth` equal in personal finance?", answer: "Assets minus Liabilities (debts)", traps: ["Monthly salary × 12", "Cash in wallet only", "Total credit card limit"], note: "What you own (savings, investments, home) minus what you owe (loans, debts) = Net Worth!", key: "bpf_networth" },
   { tier: 1, prompt: "In investing, what does a `Bull Market` describe?", answer: "Rising prices & investor optimism", traps: ["Falling prices & panic selling", "Closed stock exchanges", "Zero interest rates"], note: "Memory trick: Bulls thrust horns UP; Bears swipe paws DOWN!", key: "bpf_bull" },
   { tier: 1, prompt: "What is the #1 purpose of an `Emergency Fund` (3–6 months of living expenses)?", answer: "Covering surprise shocks without high-interest debt", traps: ["Day-trading risky meme stocks", "Buying luxury vacations", "Paying zero taxes"], note: "Liquid cash in a safe savings account protects you from job loss or sudden medical bills.", key: "bpf_emergency" },
   { tier: 1, prompt: "Why is `Compound Interest` often called the '8th Wonder of the World'?", answer: "You earn interest ON your previous interest", traps: ["Banks double your balance every week", "It eliminates all inflation", "It never requires saving money"], note: "Reinvested returns snowball exponentially over decades — starting early beats investing more later!", key: "bpf_compound" },
   { tier: 2, prompt: "What is `Diversification` in an investment portfolio?", answer: "Spreading money across varied assets to cut risk", traps: ["Putting 100% into one hot stock", "Keeping all cash under a mattress", "Trading every 5 minutes"], note: "Don't put all your eggs in one basket — index funds diversify across hundreds of companies instantly!", key: "bpf_diversify" },
   { tier: 2, prompt: "What is a stock `Dividend`?", answer: "A share of company profits paid out to shareholders", traps: ["A broker penalty fee", "A bank loan interest rate", "A stock price crash"], note: "Mature profitable companies often pay regular quarterly cash dividends per share.", key: "bpf_dividend" },
   { tier: 2, prompt: "What does `Liquidity` mean for an asset?", answer: "How fast you can turn it into cash cleanly", traps: ["How much water a factory uses", "Whether a stock pays dividends", "How expensive a house is"], note: "Cash and public shares are highly liquid; real estate takes months to sell (illiquid).", key: "bpf_liquidity" },
   { tier: 3, prompt: "What is the key difference between `APR` and `APY`?", answer: "APY includes compounding; APR is the base annual rate", traps: ["APR includes compounding; APY does not", "APY applies only to mortgages", "They are identical"], note: "Because of compounding, savings APY looks higher than APR — and credit card debt compounds faster than its headline APR!", key: "bpf_apr_apy" },
];

const bizPersonalFinanceSpec: ArchetypeSpec<"biz_personal_finance"> = {
   id: "biz_personal_finance",
   weight: 1.05,
   generate(tier, rng) {
      const eligible = PERSONAL_FINANCE.filter((p) => p.tier <= tier);
      const item = pick(eligible.length ? eligible : PERSONAL_FINANCE, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

const ECONOMICS_ITEMS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "What does `Inflation` do to the purchasing power of cash sitting idle?", answer: "Reduces it (each unit buys less over time)", traps: ["Increases it every month", "Keeps prices frozen forever", "Turns cash into gold"], note: "Rising general prices erode the real value of uninvested cash over time.", key: "be_inflation" },
   { tier: 1, prompt: "In startup jargon, what is a `'Unicorn'` company?", answer: "A private startup valued at $1 billion+", traps: ["Any company founded in Europe", "A firm with 1 employee", "A company with zero revenue"], note: "Coined by Aileen Lee in 2013 — Flutterwave, OPay, Interswitch, and Stripe all achieved unicorn status!", key: "be_unicorn" },
   { tier: 1, prompt: "What does `IPO` stand for when a private company first sells shares on a stock exchange?", answer: "Initial Public Offering", traps: ["International Profit Order", "Internal Price Option", "Investor Payout Office"], note: "An IPO lets the general public buy shares in a formerly private company.", key: "be_ipo" },
   { tier: 2, prompt: "What does `GDP` measure for a country?", answer: "Total value of goods & services produced domestically", traps: ["Total government cash reserves", "Population growth rate", "Average monthly stock gain"], note: "Gross Domestic Product tracks the overall size and growth of a national economy.", key: "be_gdp" },
   { tier: 2, prompt: "What is `Opportunity Cost` in economics?", answer: "The value of the next-best choice you gave up", traps: ["A store's shipping fee", "Taxes paid on salary", "A free promotional coupon"], note: "Every choice has a hidden cost: choosing Option A means giving up the benefit of Option B!", key: "be_oppcost" },
   { tier: 3, prompt: "Why do Central Banks typically RAISE benchmark interest rates during high inflation?", answer: "To cool borrowing/spending and slow price rises", traps: ["To print more paper currency", "To make mortgages cheaper", "To boost crypto prices"], note: "Higher rates make loans pricier and savings more attractive, cooling overheated demand.", key: "be_rates" },
];

const bizEconomicsSpec: ArchetypeSpec<"biz_economics"> = {
   id: "biz_economics",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = ECONOMICS_ITEMS.filter((e) => e.tier <= tier);
      const item = pick(eligible.length ? eligible : ECONOMICS_ITEMS, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

export const BUSINESS_FINANCE_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<BusinessFinanceArchetype>> = [
   bizMoneyMathSpec,
   bizStockTickersSpec,
   bizFoundersStoriesSpec,
   bizPersonalFinanceSpec,
   bizEconomicsSpec,
];

export type BusinessFinanceQuestion = ProceduralQuestion<BusinessFinanceArchetype>;

export function generateBusinessFinanceRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): BusinessFinanceQuestion {
   return runMatchDirectorRound(BUSINESS_FINANCE_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateBusinessFinanceMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): BusinessFinanceQuestion[] {
   return runMatchDirectorMatch(seed, count, BUSINESS_FINANCE_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
