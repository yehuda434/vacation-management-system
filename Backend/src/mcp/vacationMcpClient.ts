import { GoogleGenAI, mcpToTool } from '@google/genai';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { env } from '../config/env.js';
import { createVacationMcpServer } from './vacationMcpServer.js';

export interface McpAskResult {
  question: string;
  answer: string;
  toolsUsed: string[];
  availableTools: string[];
  source: 'gemini-mcp' | 'direct-mcp';
}

const HEBREW_DESTINATION_MAP: Array<{ he: string; en: string }> = [
  { he: 'טוקיו', en: 'tokyo' },
  { he: 'יפן', en: 'japan' },
  { he: 'רומא', en: 'rome' },
  { he: 'איטליה', en: 'italy' },
  { he: 'רודוס', en: 'rhodes' },
  { he: 'קורפו', en: 'corfu' },
  { he: 'סנטוריני', en: 'santorini' },
  { he: 'יוון', en: 'greece' },
  { he: 'פריז', en: 'paris' },
  { he: 'צרפת', en: 'france' },
  { he: 'ברצלונה', en: 'barcelona' },
  { he: 'ספרד', en: 'spain' },
  { he: 'אמסטרדם', en: 'amsterdam' },
  { he: 'הולנד', en: 'netherlands' },
  { he: 'ליסבון', en: 'lisbon' },
  { he: 'פורטוגל', en: 'portugal' },
  { he: 'שוויץ', en: 'switzerland' },
  { he: 'אלפים', en: 'alps' },
  { he: 'פוקט', en: 'phuket' },
  { he: 'תאילנד', en: 'thailand' },
  { he: 'מלדיב', en: 'maldives' },
  { he: 'הוואי', en: 'hawaii' },
  { he: 'מאווי', en: 'lahaina' },
  { he: 'ג׳מייקה', en: 'jamaica' },
  { he: "ג'מייקה", en: 'jamaica' },
  { he: 'מונטגו', en: 'montego' },
];

function containsHebrew(text: string): boolean {
  return /[\u0590-\u05FF]/.test(text);
}

function extractTextFromToolResult(result: unknown): string {
  if (!result || typeof result !== 'object') return '{}';
  const content = (result as { content?: Array<{ type?: string; text?: string }> }).content;
  if (Array.isArray(content)) {
    const firstText = content.find((c) => c.type === 'text' && typeof c.text === 'string');
    if (firstText?.text) return firstText.text;
  }
  return '{}';
}

async function answerViaDirectMcpTools(
  mcpClient: Client,
  question: string,
  availableTools: string[]
): Promise<McpAskResult> {
  const isHe = containsHebrew(question);
  const q = question.toLowerCase();
  const toolsUsed: string[] = [];

  // Translate any Hebrew destination keywords to English search tokens
  let translatedKeyword = '';
  for (const pair of HEBREW_DESTINATION_MAP) {
    if (q.includes(pair.he)) {
      translatedKeyword = pair.en;
      break;
    }
  }

  const asksEurope = q.includes('europe') || q.includes('אירופה') || q.includes('אירופ');
  const asksActive =
    q.includes('active') ||
    q.includes('ongoing') ||
    q.includes('right now') ||
    q.includes('פעיל') ||
    q.includes('כרגע');
  const asksUpcoming =
    q.includes('upcoming') ||
    q.includes('future') ||
    q.includes('not started') ||
    q.includes('עתיד') ||
    q.includes('טרם החלו');
  const asksPast =
    q.includes('past') || q.includes('ended') || q.includes('הסתיימ') || q.includes('עבר');
  const asksAverage =
    q.includes('average') || q.includes('avg') || q.includes('mean') || q.includes('ממוצע');
  const asksCheapest =
    q.includes('cheap') ||
    q.includes('lowest') ||
    q.includes('minimum') ||
    q.includes('זול') ||
    q.includes('נמוך');
  const asksExpensive =
    q.includes('expensive') ||
    q.includes('highest') ||
    q.includes('maximum') ||
    q.includes('luxury') ||
    q.includes('יקר') ||
    q.includes('גבוה');
  const asksLikes =
    q.includes('like') ||
    q.includes('popular') ||
    q.includes('favorite') ||
    q.includes('לייק') ||
    q.includes('אהוב') ||
    q.includes('פופולר');

  // Check numeric budget queries (e.g. "under $1500", "below 2000", "עד 1600", "מתחת ל-2000")
  const underMatch = q.match(
    /(?:under|below|less than|up to|max|מתחת ל-?|עד)\s*\$?\s*(\d{3,5})/
  );
  const overMatch = q.match(
    /(?:over|above|more than|at least|min|מעל|יותר מ-?)\s*\$?\s*(\d{3,5})/
  );

  if (underMatch || overMatch) {
    const maxPrice = underMatch ? Number(underMatch[1]) : undefined;
    const minPrice = overMatch ? Number(overMatch[1]) : undefined;
    toolsUsed.push('search_vacations');
    const raw = await mcpClient.callTool({
      name: 'search_vacations',
      arguments: {
        ...(maxPrice !== undefined ? { maxPrice } : {}),
        ...(minPrice !== undefined ? { minPrice } : {}),
      },
    });
    const data = JSON.parse(extractTextFromToolResult(raw)) as {
      matchCount: number;
      vacations: Array<{
        destination: string;
        startDate: string;
        endDate: string;
        price: number;
        status: string;
      }>;
    };
    const list = data.vacations
      .map(
        (v) =>
          `• ${v.destination} (${v.startDate} to ${v.endDate}) – $${v.price} [${v.status}]`
      )
      .join('\n');
    const criteriaText =
      maxPrice !== undefined
        ? isHe
          ? `עד $${maxPrice}`
          : `up to $${maxPrice}`
        : isHe
          ? `מעל $${minPrice}`
          : `above $${minPrice}`;

    const answer =
      data.matchCount === 0
        ? isHe
          ? `לא נמצאו חופשות בטווח המחיר (${criteriaText}).`
          : `No vacations found matching price filter (${criteriaText}).`
        : isHe
          ? `נמצאו ${data.matchCount} חופשות בטווח המחיר (${criteriaText}):\n${list}`
          : `Found ${data.matchCount} vacations matching price filter (${criteriaText}):\n${list}`;

    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  // 1. Europe upcoming vacations
  if (asksEurope) {
    toolsUsed.push('get_upcoming_vacations');
    const raw = await mcpClient.callTool({
      name: 'get_upcoming_vacations',
      arguments: { europeOnly: true },
    });
    const data = JSON.parse(extractTextFromToolResult(raw)) as {
      upcomingCount: number;
      vacations: Array<{
        destination: string;
        startDate: string;
        endDate: string;
        price: number;
      }>;
    };

    const list = data.vacations
      .map((v) => `• ${v.destination} (${v.startDate} to ${v.endDate}) – $${v.price}`)
      .join('\n');

    const answer = isHe
      ? `נמצאו ${data.upcomingCount} חופשות עתידיות למדינות באירופה במסד הנתונים:\n${list}`
      : `There are ${data.upcomingCount} upcoming vacations to European countries in our database:\n${list}`;

    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  // 2. Active vacations
  if (asksActive) {
    toolsUsed.push('get_active_vacations');
    const raw = await mcpClient.callTool({
      name: 'get_active_vacations',
      arguments: {},
    });
    const data = JSON.parse(extractTextFromToolResult(raw)) as {
      today: string;
      activeCount: number;
      vacations: Array<{
        destination: string;
        startDate: string;
        endDate: string;
        price: number;
      }>;
    };

    const list = data.vacations
      .map((v) => `• ${v.destination} (${v.startDate} to ${v.endDate}) – $${v.price}`)
      .join('\n');

    const answer = isHe
      ? `נכון להיום (${data.today}), קיימות כרגע ${data.activeCount} חופשות פעילות במסד הנתונים${
          data.activeCount > 0 ? `:\n${list}` : '.'
        }`
      : `As of today (${data.today}), there are currently ${data.activeCount} active vacations${
          data.activeCount > 0 ? `:\n${list}` : '.'
        }`;

    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  // 3. Past / ended vacations
  if (asksPast) {
    toolsUsed.push('search_vacations');
    const raw = await mcpClient.callTool({
      name: 'search_vacations',
      arguments: { status: 'past' },
    });
    const data = JSON.parse(extractTextFromToolResult(raw)) as {
      matchCount: number;
      vacations: Array<{
        destination: string;
        startDate: string;
        endDate: string;
        price: number;
      }>;
    };
    const list = data.vacations
      .map((v) => `• ${v.destination} (${v.startDate} to ${v.endDate}) – $${v.price}`)
      .join('\n');
    const answer = isHe
      ? `קיימות ${data.matchCount} חופשות שכבר הסתיימו במסד הנתונים:\n${list}`
      : `There are ${data.matchCount} past vacations that have already ended:\n${list}`;
    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  // 4. Upcoming vacations
  if (asksUpcoming) {
    toolsUsed.push('get_upcoming_vacations');
    const raw = await mcpClient.callTool({
      name: 'get_upcoming_vacations',
      arguments: { europeOnly: false },
    });
    const data = JSON.parse(extractTextFromToolResult(raw)) as {
      upcomingCount: number;
      vacations: Array<{
        destination: string;
        startDate: string;
        endDate: string;
        price: number;
      }>;
    };

    const list = data.vacations
      .map((v) => `• ${v.destination} (${v.startDate} to ${v.endDate}) – $${v.price}`)
      .join('\n');

    const answer = isHe
      ? `קיימות ${data.upcomingCount} חופשות עתידיות במסד הנתונים:\n${list}`
      : `There are ${data.upcomingCount} upcoming vacations in our database:\n${list}`;

    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  // 5. Fetch catalog + statistics via MCP for destination / price / list questions
  toolsUsed.push('get_all_vacations', 'get_vacation_statistics');
  const [allRaw, statsRaw] = await Promise.all([
    mcpClient.callTool({ name: 'get_all_vacations', arguments: {} }),
    mcpClient.callTool({ name: 'get_vacation_statistics', arguments: {} }),
  ]);

  const allData = JSON.parse(extractTextFromToolResult(allRaw)) as {
    vacations: Array<{
      destination: string;
      description: string;
      startDate: string;
      endDate: string;
      price: number;
      status: string;
      likesCount: number;
    }>;
  };
  const stats = JSON.parse(extractTextFromToolResult(statsRaw)) as {
    totalVacations: number;
    activeCount: number;
    upcomingCount: number;
    pastCount: number;
    averagePrice: number;
    cheapestVacation: { destination: string; price: number; startDate: string; endDate: string } | null;
    mostExpensiveVacation: { destination: string; price: number; startDate: string; endDate: string } | null;
    totalLikes: number;
    topLikedVacations: Array<{ destination: string; likesCount: number; price: number }>;
  };

  // Check if user mentioned a specific destination (English or Hebrew!)
  const matchedDestinations = allData.vacations.filter((v) => {
    const destLower = v.destination.toLowerCase();
    if (translatedKeyword && destLower.includes(translatedKeyword)) {
      return true;
    }
    const tokens = destLower.split(/[,\s]+/).filter((t) => t.length > 2);
    return tokens.some((token) => q.includes(token));
  });

  if (matchedDestinations.length > 0) {
    const details = matchedDestinations
      .map(
        (v) =>
          `• ${v.destination}\n  Dates: ${v.startDate} to ${v.endDate} (${v.status})\n  Price: $${v.price} | Likes: ${v.likesCount}\n  Details: ${v.description}`
      )
      .join('\n\n');
    const answer = isHe
      ? `נמצאו ${matchedDestinations.length} חופשות תואמות במסד הנתונים:\n\n${details}`
      : `Found ${matchedDestinations.length} matching vacation(s) in our database:\n\n${details}`;
    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  if (asksAverage) {
    const answer = isHe
      ? `ממוצע מחירי החופשות במסד הנתונים (מתוך ${stats.totalVacations} חופשות) הוא $${stats.averagePrice}.\nהחופשה הזולה ביותר היא ${stats.cheapestVacation?.destination} ($${stats.cheapestVacation?.price}) והיקרה ביותר היא ${stats.mostExpensiveVacation?.destination} ($${stats.mostExpensiveVacation?.price}).`
      : `The average vacation price across all ${stats.totalVacations} vacations in our database is $${stats.averagePrice}.\nPrices range from $${stats.cheapestVacation?.price} (${stats.cheapestVacation?.destination}) to $${stats.mostExpensiveVacation?.price} (${stats.mostExpensiveVacation?.destination}).`;
    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  if (asksCheapest) {
    const c = stats.cheapestVacation;
    const answer = isHe
      ? `החופשה הזולה ביותר במסד הנתונים היא ${c?.destination} במחיר של $${c?.price} (${c?.startDate} עד ${c?.endDate}).`
      : `The most affordable vacation in our database is ${c?.destination} at $${c?.price} (${c?.startDate} to ${c?.endDate}).`;
    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  if (asksExpensive) {
    const m = stats.mostExpensiveVacation;
    const answer = isHe
      ? `החופשה היקרה והיוקרתית ביותר במסד הנתונים היא ${m?.destination} במחיר של $${m?.price} (${m?.startDate} עד ${m?.endDate}).`
      : `The most luxurious vacation in our database is ${m?.destination} at $${m?.price} (${m?.startDate} to ${m?.endDate}).`;
    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  if (asksLikes) {
    const topList = stats.topLikedVacations
      .map((v) => `• ${v.destination}: ${v.likesCount} likes ($${v.price})`)
      .join('\n');
    const answer = isHe
      ? `סה"כ בוצעו ${stats.totalLikes} סימוני Like במערכת. החופשות האהובות ביותר הן:\n${topList}`
      : `There are ${stats.totalLikes} total likes recorded across all vacations. Top liked destinations:\n${topList}`;
    return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
  }

  // Full catalog & summary fallback (answers "what vacations do you have?", "how many vacations?", etc.)
  const catalogPreview = allData.vacations
    .map(
      (v) =>
        `• ${v.destination} (${v.startDate} – ${v.endDate}) — $${v.price} [${v.status}, ${v.likesCount} ♥]`
    )
    .join('\n');

  const answer = isHe
    ? `במסד הנתונים קיימות סה"כ ${stats.totalVacations} חופשות (${stats.activeCount} פעילות כרגע, ${stats.upcomingCount} עתידיות, ${stats.pastCount} שהסתיימו) במחיר ממוצע של $${stats.averagePrice}:\n\n${catalogPreview}`
    : `Our database currently holds ${stats.totalVacations} vacations (${stats.activeCount} active now, ${stats.upcomingCount} upcoming, ${stats.pastCount} ended) with an average price of $${stats.averagePrice}:\n\n${catalogPreview}`;

  return { question, answer, toolsUsed, availableTools, source: 'direct-mcp' };
}

export async function askVacationMcp(question: string): Promise<McpAskResult> {
  const mcpServer = createVacationMcpServer();
  const mcpClient = new Client({
    name: 'vacations-backend-mcp-client',
    version: '1.0.0',
  });

  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await mcpServer.connect(serverTransport);
  await mcpClient.connect(clientTransport);

  try {
    const toolsList = await mcpClient.listTools();
    const availableTools = toolsList.tools.map((t) => t.name);

    if (env.geminiApiKey) {
      const ai = new GoogleGenAI({
        apiKey: env.geminiApiKey,
        ...(env.geminiApiKey.startsWith('AQ.') ? { vertexai: true } : {}),
      });
      const candidateModels = Array.from(
        new Set([env.geminiModel, 'gemini-2.5-flash', 'gemini-2.0-flash'])
      );

      for (const modelName of candidateModels) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: question,
            config: {
              temperature: 0.2,
              systemInstruction:
                'You are an intelligent Vacation Database Assistant connected to a live MySQL database exclusively through an MCP (Model Context Protocol) Server. ' +
                'Always invoke the appropriate MCP tools to retrieve accurate, real-time data before answering. ' +
                'Never invent vacation names, dates, or prices that are not returned by the MCP tools. ' +
                'Respond clearly and concisely in the exact same language as the user question (answer in Hebrew if asked in Hebrew, or in English if asked in English).',
              tools: [mcpToTool(mcpClient)],
            },
          });

          const answerText = response.text?.trim();
          if (answerText) {
            return {
              question,
              answer: answerText,
              toolsUsed: availableTools,
              availableTools,
              source: 'gemini-mcp',
            };
          }
        } catch (err) {
          console.warn(
            `[MCP+Gemini] Model "${modelName}" failed, trying fallback:`,
            err instanceof Error ? err.message : err
          );
        }
      }
    }

    return await answerViaDirectMcpTools(mcpClient, question, availableTools);
  } finally {
    await mcpClient.close().catch(() => undefined);
    await mcpServer.close().catch(() => undefined);
  }
}
