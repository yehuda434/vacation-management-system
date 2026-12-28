import { GoogleGenAI, Type } from '@google/genai';
import { RowDataPacket } from 'mysql2';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

export interface AiRecommendationResult {
  destination: string;
  title: string;
  subtitle: string;
  overview: string;
  highlights: string[];
  travelTip: string;
  bestTimeToVisit: string;
  source: 'gemini' | 'fallback';
}

interface CuratedGuide {
  keywords: string[];
  subtitle: string;
  overview: string;
  highlights: string[];
  travelTip: string;
  bestTimeToVisit: string;
}

const CURATED_GUIDES: CuratedGuide[] = [
  {
    keywords: ['tokyo', 'japan', 'טוקיו', 'יפן'],
    subtitle: 'Where Ancient Shrines Meet Futuristic Neon Skylines',
    overview:
      'Tokyo blends centuries-old Zen temples and tranquil gardens with electric districts, Michelin-starred ramen counters, and cutting-edge pop culture across distinct neighborhoods.',
    highlights: [
      'Asakusa & Senso-ji Temple – walk through the iconic Kaminarimon Gate and browse traditional Nakamise-dori street snacks',
      'Shibuya Crossing & Shibuya Sky – experience the world-famous scramble intersection and 360-degree sunset views toward Mount Fuji',
      'Meiji Shrine & Harajuku – stroll beneath towering forested torii gates before exploring vibrant Takeshita Street boutiques',
      'Tsukiji Outer Market & Shinjuku Omoide Yokocho – taste fresh sushi, tamagoyaki, and authentic izakaya yakitori alleys',
    ],
    travelTip:
      'Load a digital Suica or Pasmo IC card onto your phone wallet for seamless tap-and-go rides across all Tokyo Metro, JR lines, and convenience stores.',
    bestTimeToVisit:
      'March–May (cherry blossom season) and October–November (crisp autumn foliage).',
  },
  {
    keywords: ['rhodes', 'רודוס'],
    subtitle: 'Explore the UNESCO Medieval Old Town & Aegean Bays',
    overview:
      'Start in Rhodes Old Town, one of Europe’s best-preserved medieval citadels, then unwind along turquoise Dodecanese coves and whitewashed cliffside villages.',
    highlights: [
      'Palace of the Grand Master of the Knights – monumental 14th-century fortress from the Knights Hospitaller era',
      'Street of the Knights & Kahal Shalom – walk cobblestone medieval inns and visit the historic Jewish Museum of Rhodes',
      'Acropolis of Lindos – climb above sugar-cube houses to ancient Doric columns overlooking St. Paul’s Bay',
      'Anthony Quinn Bay & Tsambika Beach – swim in crystal-clear emerald waters framed by pine-covered cliffs',
    ],
    travelTip:
      'Explore Rhodes Old Town early in the morning or after 5 PM when cruise-ship crowds depart and the medieval stone alleys glow in golden light.',
    bestTimeToVisit:
      'May–June and September–October for warm swimming waters without peak August heat.',
  },
  {
    keywords: ['rome', 'italy', 'רומא', 'איטליה'],
    subtitle: 'Eternal City of Ancient Wonders & Trattoria Dining',
    overview:
      'Rome is an open-air museum spanning nearly three millennia of imperial monuments, Renaissance piazzas, Baroque fountains, and unforgettable Roman pasta.',
    highlights: [
      'Colosseum, Roman Forum & Palatine Hill – walk the arena floor and ancient civic heart of Imperial Rome',
      'Pantheon & Piazza Navona – marvel at the unreinforced concrete dome before sipping espresso beside Bernini’s fountains',
      'Vatican Museums, Sistine Chapel & St. Peter’s Basilica – admire Michelangelo’s frescoes and climb the dome for sweeping city views',
      'Trastevere Evening Stroll – wander ivy-draped alleys for authentic cacio e pepe, carbonara, and artisanal gelato',
    ],
    travelTip:
      'Pre-book timed-entry tickets for the Colosseum and Vatican Museums at least two weeks ahead, and toss your Trevi Fountain coin at sunrise for an empty piazza.',
    bestTimeToVisit:
      'April–early June and late September–October for mild sightseeing weather.',
  },
  {
    keywords: ['paris', 'france', 'פריז', 'צרפת'],
    subtitle: 'Art Masterpieces, Café Culture & Seine River Boulevards',
    overview:
      'Paris enchants visitors with grand Haussmann boulevards, world-leading art museums, neighborhood boulangeries, and romantic evening cruises along the Seine.',
    highlights: [
      'Louvre Museum & Tuileries Garden – see classic masterpieces before strolling through manicured royal gardens to Place de la Concorde',
      'Eiffel Tower & Seine Sunset Cruise – watch the tower sparkle on the hour from Champ de Mars or a glass-canopy riverboat',
      'Musée d’Orsay & Saint-Germain-des-Prés – explore Impressionist icons inside a Beaux-Arts railway station',
      'Montmartre & Sacré-Cœur – climb charming artistic cobblestone lanes for panoramic views over Parisian rooftops',
    ],
    travelTip:
      'Order pastries at a neighborhood artisan boulangerie and reserve museum time slots online—most national museums are closed on Mondays or Tuesdays.',
    bestTimeToVisit:
      'April–June and September–October when sidewalk cafés and parks are at their finest.',
  },
  {
    keywords: ['swiss', 'switzerland', 'alps', 'zermatt', 'שוויץ', 'אלפים'],
    subtitle: 'Glacier Peaks, Panoramic Alpine Trains & Mountain Spas',
    overview:
      'The Swiss Alps offer dramatic snow-dusted peaks, emerald glacial lakes, car-free chalet villages, and legendary scenic rail journeys.',
    highlights: [
      'Zermatt & Gornergrat Railway – ride Europe’s highest open-air cogwheel train for close-up views of the iconic Matterhorn',
      'Glacier Express Scenic Route – cross dramatic stone viaducts and alpine passes inside panoramic glass carriages',
      'Interlaken & Jungfraujoch – journey to the "Top of Europe" ice palace and overlook the Aletsch Glacier',
      'Thermal Alpine Spas & Chalet Fondue – soak in outdoor heated mineral pools surrounded by snow-covered peaks',
    ],
    travelTip:
      'Consider a Swiss Travel Pass if taking multiple mountain trains, boats, and buses—it covers intercity rail and discounts alpine cable cars by up to 50%.',
    bestTimeToVisit:
      'December–March for skiing and winter markets; June–September for alpine hiking and lakes.',
  },
  {
    keywords: ['maui', 'lahaina', 'hilo', 'hawaii', 'הוואי'],
    subtitle: 'Volcanic Landscapes, Golden Beaches & Pacific Aloha Spirit',
    overview:
      'Hawaii combines lush rainforest waterfalls, dramatic volcanic craters, coral-reef snorkeling with sea turtles, and unforgettable Pacific Ocean sunsets.',
    highlights: [
      'Kaanapali Beach & Black Rock Snorkeling – swim alongside green sea turtles in calm, crystal-clear Pacific waters',
      'Haleakala or Hawaii Volcanoes National Park – witness surreal volcanic craters above the clouds at sunrise',
      'Scenic Coastal & Waterfall Drives – explore tropical botanical gardens, bamboo forests, and cascading falls',
      'Sunset Catamaran Sail & Whale Watching – spot humpback whales (in winter) or spinner dolphins along the coast',
    ],
    travelTip:
      'Pack reef-safe mineral sunscreen (required by Hawaiian law) and reserve sunrise national park entry permits well in advance.',
    bestTimeToVisit:
      'April–May and September–November for warm weather, calm surf, and fewer crowds (December–March for whale watching).',
  },
  {
    keywords: ['barcelona', 'spain', 'ברצלונה', 'ספרד'],
    subtitle: 'Gaudí Architecture, Mediterranean Beaches & Tapas Culture',
    overview:
      'Barcelona pulses with Catalan modernist architecture, sunlit Mediterranean beaches, medieval Gothic lanes, and buzzing late-night tapas bars.',
    highlights: [
      'Sagrada Família & Park Güell – admire Antoni Gaudí’s soaring stained-glass basilica and mosaic hilltop terrace',
      'Gothic Quarter (Barri Gòtic) & El Born – get lost in medieval plazas, Picasso Museum alleys, and artisan boutiques',
      'Casa Batlló & Passeig de Gràcia – tour undulating modernist facades along Barcelona’s grand boulevard',
      'La Boqueria Market & Barceloneta Waterfront – sample Iberian tapas, fresh seafood paella, and seaside promenades',
    ],
    travelTip:
      'Dinner in Barcelona starts late (around 8:30–10:00 PM); enjoy afternoon "menú del día" lunch specials at local neighborhood restaurants for exceptional value.',
    bestTimeToVisit: 'May–June and September–October for beach weather without peak humidity.',
  },
  {
    keywords: ['amsterdam', 'netherlands', 'אמסטרדם', 'הולנד'],
    subtitle: '17th-Century Canals, World-Class Art & Cycling Culture',
    overview:
      'Amsterdam charms travelers with its UNESCO-listed canal ring, gabled brick townhouses, master paintings, and relaxed café culture.',
    highlights: [
      'Rijksmuseum & Van Gogh Museum – view Rembrandt’s Night Watch and the world’s largest Van Gogh collection at Museumplein',
      'Jordaan District & Nine Streets (De 9 Straatjes) – browse independent boutiques, courtyard gardens, and canalside cafés',
      'Golden Age Canal Cruise – glide under illuminated stone bridges in an open or glass-topped electric boat at dusk',
      'Vondelpark & Day Trip to Tulip Fields / Zaanse Schans – cycle leafy park paths or visit historic Dutch windmills',
    ],
    travelTip:
      'Book Van Gogh Museum and Anne Frank House tickets weeks in advance—walk-up tickets are never sold at the door.',
    bestTimeToVisit:
      'Mid-April–May (tulip bloom) and September for mild canal-cruising weather.',
  },
  {
    keywords: ['phuket', 'thailand', 'פוקט', 'תאילנד'],
    subtitle: 'Turquoise Andaman Islands, Night Markets & Tropical Resorts',
    overview:
      'Phuket pairs palm-fringed white-sand beaches and dramatic limestone bays with colorful Sino-Portuguese heritage and vibrant Thai street food.',
    highlights: [
      'Phang Nga Bay & Hong Islands Boat Tour – kayak through emerald lagoons and towering limestone sea caves',
      'Old Phuket Town & Sunday Walking Street Market – admire pastel Sino-Portuguese shophouses and sample southern Thai curries',
      'Kata Noi & Freedom Beach – relax on powdery soft sand coves with clear snorkeling waters',
      'Big Buddha & Promthep Cape Sunset – take in sweeping 360-degree island views at golden hour',
    ],
    travelTip:
      'Schedule island-hopping boat charters departing at 6:30–7:00 AM to arrive at Maya Bay and Phang Nga lagoons before day-trip speedboats.',
    bestTimeToVisit:
      'November–March (dry northeast monsoon season with sunny skies and calm turquoise seas).',
  },
  {
    keywords: ['maldives', 'מלדיביים'],
    subtitle: 'Private Overwater Villas & Pristine Coral Atolls',
    overview:
      'The Maldives offers ultimate barefoot luxury across coral islands with crystal lagoons, house-reef snorkeling, and starlit sandbank dining.',
    highlights: [
      'Overwater Villa Lagoon Living – step directly from your private sundeck into warm, glass-clear turquoise water',
      'House Reef Snorkeling & Manta Ray Excursions – swim alongside reef sharks, sea turtles, and graceful manta rays',
      'Private Sandbank Picnic & Dolphin Sunsetdhoni Cruise – watch spinner dolphins leap across fiery Indian Ocean sunsets',
      'Underwater Dining & Overwater Spa Pavilions – enjoy marine-view gastronomy and soothing ocean-breeze treatments',
    ],
    travelTip:
      'Choose a resort with a vibrant "house reef" accessible from the beach so you can snorkel world-class coral gardens anytime without booking boat trips.',
    bestTimeToVisit: 'December–April for dry, sunny tropical days and maximum underwater visibility.',
  },
];

function containsHebrew(text: string): boolean {
  return /[\u0590-\u05FF]/.test(text);
}

async function buildFallbackRecommendation(
  destination: string
): Promise<AiRecommendationResult> {
  const normalized = destination.trim().toLowerCase();
  const matchedGuide = CURATED_GUIDES.find((g) =>
    g.keywords.some((kw) => normalized.includes(kw))
  );

  if (matchedGuide) {
    return {
      destination,
      title: `${destination} Vacation Recommendations`,
      subtitle: matchedGuide.subtitle,
      overview: matchedGuide.overview,
      highlights: matchedGuide.highlights,
      travelTip: matchedGuide.travelTip,
      bestTimeToVisit: matchedGuide.bestTimeToVisit,
      source: 'fallback',
    };
  }

  const isHebrew = containsHebrew(destination);

  let dbDescription = '';
  let dbDates = '';
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT destination, description, start_date, end_date, price FROM vacations WHERE destination LIKE ? LIMIT 1',
      [`%${destination}%`]
    );
    if (rows.length > 0) {
      dbDescription = String(rows[0].description || '');
      dbDates = `${String(rows[0].start_date).slice(0, 10)} – ${String(rows[0].end_date).slice(0, 10)}`;
    }
  } catch {
    // Ignore DB lookup issues in fallback
  }

  if (isHebrew) {
    return {
      destination,
      title: `המלצות לחופשה ב-${destination}`,
      subtitle: `חוויות מומלצות בטיול ל-${destination}`,
      overview:
        dbDescription ||
        `${destination} מציע שילוב עשיר של תרבות מקומית, נקודות ציון מפורסמות, קולינריה אותנטית ונופים ייחודיים לחופשה מהנה.`,
      highlights: [
        `סיור באתרי הדגל ובשכונות המרכזיות של ${destination}`,
        `היכרות עם הקולינריה המקומית בשווקים ומסעדות נבחרות ב-${destination}`,
        `נקודות תצפית פנורמיות ומוקדי פנאי מומלצים בשעות השקיעה`,
        `טיול יום לטבע, חופים או עיירות ציוריות בסביבת ${destination}`,
      ],
      travelTip:
        'כדי לקבל המלצות AI מותאמות אישית בזמן אמת לכל יעד בעולם, הוסף מפתח GEMINI_API_KEY בקובץ .env.',
      bestTimeToVisit: dbDates ? `חופשה זמינה בקטלוג: ${dbDates}` : 'אביב וסתיו למזג אוויר אידיאלי',
      source: 'fallback',
    };
  }

  return {
    destination,
    title: `${destination} Vacation Recommendations`,
    subtitle: `Discover Signature Experiences in ${destination}`,
    overview:
      dbDescription ||
      `Plan an unforgettable getaway to ${destination}, exploring its signature landmarks, vibrant neighborhoods, regional cuisine, and scenic surroundings.`,
    highlights: [
      `Iconic Landmarks of ${destination} – tour the most celebrated cultural and architectural highlights`,
      `Regional Gastronomy – sample authentic local dishes at top-rated markets and neighborhood eateries in ${destination}`,
      `Panoramic Viewpoints – capture golden-hour views from ${destination}'s most scenic lookouts and promenades`,
      `Surrounding Day Trips – venture out to nearby natural wonders, coastlines, or historic towns around ${destination}`,
    ],
    travelTip:
      'Reserve top attractions online in advance and use local transit passes to explore neighborhoods efficiently.',
    bestTimeToVisit: dbDates
      ? `Available catalog dates: ${dbDates}`
      : 'Shoulder seasons (Spring & Autumn) for ideal weather and lighter crowds.',
    source: 'fallback',
  };
}

export async function generateDestinationRecommendation(
  destination: string
): Promise<AiRecommendationResult> {
  if (!env.geminiApiKey) {
    return buildFallbackRecommendation(destination);
  }

  const ai = new GoogleGenAI({
    apiKey: env.geminiApiKey,
    ...(env.geminiApiKey.startsWith('AQ.') ? { vertexai: true } : {}),
  });
  const isHebrew = containsHebrew(destination);
  const languageDirective = isHebrew
    ? 'Write all fields in natural, engaging Hebrew.'
    : 'Write all fields in natural, engaging English.';

  const candidateModels = Array.from(
    new Set([env.geminiModel, 'gemini-2.5-flash', 'gemini-2.0-flash'])
  );

  for (const modelName of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: `Create a concise, inspiring travel recommendation guide specifically tailored for a vacation in "${destination}". Include authentic landmarks, specific local tips, and accurate seasonal advice. ${languageDirective}`,
        config: {
          temperature: 0.7,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: 'Main recommendation title, e.g. "Tokyo Vacation Recommendations"',
              },
              subtitle: {
                type: Type.STRING,
                description: 'Engaging destination-specific heading',
              },
              overview: {
                type: Type.STRING,
                description: '2-3 sentences introducing the destination and its unique atmosphere',
              },
              highlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '4 specific real-world landmarks or experiences in this destination',
              },
              travelTip: {
                type: Type.STRING,
                description: 'A practical destination-specific insider travel tip',
              },
              bestTimeToVisit: {
                type: Type.STRING,
                description: 'Best months or seasons to visit this exact destination',
              },
            },
            required: [
              'title',
              'subtitle',
              'overview',
              'highlights',
              'travelTip',
              'bestTimeToVisit',
            ],
          },
        },
      });

      const rawText = response.text?.trim();
      if (rawText) {
        const parsed = JSON.parse(rawText) as Omit<
          AiRecommendationResult,
          'destination' | 'source'
        >;
        if (parsed.title && parsed.overview && Array.isArray(parsed.highlights)) {
          return {
            destination,
            title: parsed.title,
            subtitle: parsed.subtitle || `Discover ${destination}`,
            overview: parsed.overview,
            highlights: parsed.highlights,
            travelTip: parsed.travelTip || '',
            bestTimeToVisit: parsed.bestTimeToVisit || '',
            source: 'gemini',
          };
        }
      }
    } catch (err) {
      console.warn(
        `[AI] Gemini model "${modelName}" failed:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  return buildFallbackRecommendation(destination);
}
