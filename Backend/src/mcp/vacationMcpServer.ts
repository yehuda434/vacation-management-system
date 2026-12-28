import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { getTodayIsoDate } from '../utils/validation.js';

interface McpVacationItem {
  id: number;
  destination: string;
  description: string;
  startDate: string;
  endDate: string;
  price: number;
  likesCount: number;
  status: 'past' | 'active' | 'upcoming';
  isEuropean: boolean;
}

const EUROPEAN_KEYWORDS = [
  'italy', 'rome', 'milan', 'venice', 'florence', 'amalfi',
  'greece', 'rhodes', 'corfu', 'santorini', 'athens', 'crete', 'mykonos',
  'france', 'paris', 'nice', 'lyon',
  'spain', 'barcelona', 'madrid', 'seville', 'mallorca', 'ibiza',
  'portugal', 'lisbon', 'porto',
  'netherlands', 'amsterdam',
  'switzerland', 'swiss', 'zurich', 'geneva', 'zermatt', 'alps',
  'germany', 'berlin', 'munich',
  'austria', 'vienna', 'salzburg',
  'united kingdom', 'uk', 'england', 'london', 'scotland', 'edinburgh',
  'ireland', 'dublin',
  'czech', 'prague',
  'hungary', 'budapest',
  'croatia', 'dubrovnik', 'split',
  'iceland', 'reykjavik',
  'norway', 'oslo', 'bergen',
  'sweden', 'stockholm',
  'denmark', 'copenhagen',
  'belgium', 'brussels', 'bruges',
  'poland', 'krakow', 'warsaw',
  'cyprus', 'paphos', 'limassol', 'malta',
];

function isEuropeanDestination(destination: string, description: string): boolean {
  const haystack = `${destination} ${description}`.toLowerCase();
  return EUROPEAN_KEYWORDS.some((kw) => haystack.includes(kw));
}

function computeStatus(
  startDate: string,
  endDate: string,
  today: string
): 'past' | 'active' | 'upcoming' {
  if (endDate < today) return 'past';
  if (startDate > today) return 'upcoming';
  return 'active';
}

async function queryAllVacationsForMcp(): Promise<{
  today: string;
  items: McpVacationItem[];
}> {
  const today = getTodayIsoDate();
  const [rows] = await pool.query<RowDataPacket[]>(
    `
    SELECT
      v.id,
      v.destination,
      v.description,
      v.start_date,
      v.end_date,
      v.price,
      COUNT(l.user_id) AS likes_count
    FROM vacations v
    LEFT JOIN likes l ON l.vacation_id = v.id
    GROUP BY v.id
    ORDER BY v.start_date ASC, v.id ASC
    `
  );

  const items: McpVacationItem[] = rows.map((row) => {
    const startDate = String(row.start_date).slice(0, 10);
    const endDate = String(row.end_date).slice(0, 10);
    const destination = String(row.destination);
    const description = String(row.description);
    return {
      id: Number(row.id),
      destination,
      description,
      startDate,
      endDate,
      price: Number(row.price),
      likesCount: Number(row.likes_count ?? 0),
      status: computeStatus(startDate, endDate, today),
      isEuropean: isEuropeanDestination(destination, description),
    };
  });

  return { today, items };
}

export function createVacationMcpServer(): McpServer {
  const server = new McpServer({
    name: 'vacations-database-mcp-server',
    version: '1.0.0',
  });

  // Tool 1: Aggregate statistics (counts, average/min/max prices, likes summary)
  server.registerTool(
    'get_vacation_statistics',
    {
      title: 'Get Vacation Database Statistics',
      description:
        'Returns aggregate statistics from the vacations database: total vacations, currently active count, upcoming count, past count, average price, minimum/cheapest vacation, maximum/most expensive vacation, total likes, and most liked vacations.',
    },
    async () => {
      const { today, items } = await queryAllVacationsForMcp();
      const totalVacations = items.length;
      const activeVacations = items.filter((v) => v.status === 'active');
      const upcomingVacations = items.filter((v) => v.status === 'upcoming');
      const pastVacations = items.filter((v) => v.status === 'past');

      const totalPrice = items.reduce((sum, v) => sum + v.price, 0);
      const averagePrice =
        totalVacations > 0 ? Number((totalPrice / totalVacations).toFixed(2)) : 0;

      const sortedByPrice = [...items].sort((a, b) => a.price - b.price);
      const cheapestVacation = sortedByPrice[0] ?? null;
      const mostExpensiveVacation = sortedByPrice[sortedByPrice.length - 1] ?? null;

      const totalLikes = items.reduce((sum, v) => sum + v.likesCount, 0);
      const topLikedVacations = [...items]
        .sort((a, b) => b.likesCount - a.likesCount)
        .slice(0, 5)
        .map((v) => ({
          destination: v.destination,
          likesCount: v.likesCount,
          price: v.price,
        }));

      const payload = {
        today,
        totalVacations,
        activeCount: activeVacations.length,
        upcomingCount: upcomingVacations.length,
        pastCount: pastVacations.length,
        averagePrice,
        cheapestVacation: cheapestVacation
          ? {
              destination: cheapestVacation.destination,
              price: cheapestVacation.price,
              startDate: cheapestVacation.startDate,
              endDate: cheapestVacation.endDate,
            }
          : null,
        mostExpensiveVacation: mostExpensiveVacation
          ? {
              destination: mostExpensiveVacation.destination,
              price: mostExpensiveVacation.price,
              startDate: mostExpensiveVacation.startDate,
              endDate: mostExpensiveVacation.endDate,
            }
          : null,
        totalLikes,
        topLikedVacations,
      };

      return {
        content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
      };
    }
  );

  // Tool 2: Currently active vacations
  server.registerTool(
    'get_active_vacations',
    {
      title: 'Get Currently Active Vacations',
      description:
        'Returns the exact count and full list of vacations that are currently active today (already started and have not yet ended).',
    },
    async () => {
      const { today, items } = await queryAllVacationsForMcp();
      const active = items.filter((v) => v.status === 'active');
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              { today, activeCount: active.length, vacations: active },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // Tool 3: Upcoming vacations (with optional Europe filter or keyword)
  server.registerTool(
    'get_upcoming_vacations',
    {
      title: 'Get Upcoming Vacations',
      description:
        'Returns future vacations that have not started yet. Supports filtering specifically for European countries/destinations (europeOnly=true) or by keyword.',
      inputSchema: {
        europeOnly: z
          .boolean()
          .optional()
          .describe('Set to true to return only upcoming vacations in European countries'),
        keyword: z
          .string()
          .optional()
          .describe('Optional country, city, or keyword filter'),
      },
    },
    async ({ europeOnly, keyword }) => {
      const { today, items } = await queryAllVacationsForMcp();
      let upcoming = items.filter((v) => v.status === 'upcoming');

      if (europeOnly) {
        upcoming = upcoming.filter((v) => v.isEuropean);
      }

      if (keyword && keyword.trim()) {
        const kw = keyword.trim().toLowerCase();
        upcoming = upcoming.filter(
          (v) =>
            v.destination.toLowerCase().includes(kw) ||
            v.description.toLowerCase().includes(kw)
        );
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                today,
                europeOnly: Boolean(europeOnly),
                upcomingCount: upcoming.length,
                vacations: upcoming,
              },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // Tool 4: Search vacations by criteria
  server.registerTool(
    'search_vacations',
    {
      title: 'Search Vacations by Filters',
      description:
        'Searches vacations in the database by destination/description keyword, price range (minPrice, maxPrice), or timeline status (all, active, upcoming, past).',
      inputSchema: {
        keyword: z.string().optional().describe('Search keyword for destination or description'),
        minPrice: z.number().optional().describe('Minimum price in USD'),
        maxPrice: z.number().optional().describe('Maximum price in USD'),
        status: z
          .enum(['all', 'active', 'upcoming', 'past'])
          .optional()
          .describe('Filter by vacation status relative to today'),
      },
    },
    async ({ keyword, minPrice, maxPrice, status }) => {
      const { today, items } = await queryAllVacationsForMcp();
      let filtered = items;

      if (status && status !== 'all') {
        filtered = filtered.filter((v) => v.status === status);
      }
      if (typeof minPrice === 'number') {
        filtered = filtered.filter((v) => v.price >= minPrice);
      }
      if (typeof maxPrice === 'number') {
        filtered = filtered.filter((v) => v.price <= maxPrice);
      }
      if (keyword && keyword.trim()) {
        const kw = keyword.trim().toLowerCase();
        filtered = filtered.filter(
          (v) =>
            v.destination.toLowerCase().includes(kw) ||
            v.description.toLowerCase().includes(kw)
        );
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              { today, matchCount: filtered.length, vacations: filtered },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  // Tool 5: Complete catalog with likes
  server.registerTool(
    'get_all_vacations',
    {
      title: 'Get All Vacations Catalog',
      description:
        'Returns all vacations in the database including destination, dates, price, status (past/active/upcoming), European flag, and total likes count.',
    },
    async () => {
      const { today, items } = await queryAllVacationsForMcp();
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              { today, totalCount: items.length, vacations: items },
              null,
              2
            ),
          },
        ],
      };
    }
  );

  return server;
}
