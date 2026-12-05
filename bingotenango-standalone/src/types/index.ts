export interface SponsorConfig {
  active: boolean;
  interval: number;
  mode: 'integrated' | 'modal';
  audioAnnounce?: boolean;
}

export interface Sponsor {
  id: string;
  name: string;
  logo: string;
  message?: string;
}

export interface BingoPrize {
  id: string;
  title: string;
  description: string;
  image: string;
  category?: string;
  order: number;
}

export interface BingoCustomization {
  headerImage?: string;
  headerHeight?: number;
  title?: string;
  subtitle?: string;
  primaryColor?: string;
  accentColor?: string;
  backgroundColor?: string;
  themeName: 'classic' | 'neon' | 'forest' | 'pastel';
  markerEmoji: string;
  numberToImageMap: Record<number, { type: 'emoji' | 'image'; value: string; label: string }>;
  soundTheme?: 'classic' | 'cyberpunk' | 'retro' | 'none';
  cardTheme?: 'classic' | 'cyberpunk' | 'dark' | 'light';
  sponsorConfig?: SponsorConfig;
  sponsors?: Sponsor[];
  prizes?: BingoPrize[];
  accessConfig?: {
    mode: 'free' | 'code';
    massiveMode?: boolean;
    maxOverlapThreshold?: number;
    formFields: {
      phone: { enabled: boolean; required: boolean };
      location: { enabled: boolean; required: boolean };
    };
    paymentInfo?: {
      bankName?: string;
      bankAccountType?: string;
      bankAccountNumber?: string;
      bankAccountOwner?: string;
      bankAccount?: string;
      sinpeNumber?: string;
      whatsappNumber?: string;
      paymentInstructions?: string;
    };
  };
}

export interface BingoGame {
  id: string;
  title: string;
  status: 'waiting' | 'playing' | 'finished';
  drawnNumbers: number[];
  winningPattern: string;
  createdAt: number;
  active: boolean;
  currentBall?: number | null;
  lastBallDrawnAt?: number;
  isDemo?: boolean;
  winnerDeclared?: boolean;
  customization?: BingoCustomization;
  currentPrizeId?: string;
  currentPrizeTitle?: string;
  lastResetAt?: number;
  latestWinner?: {
    playerName: string;
    prizeTitle: string;
    timestamp: number;
  };
  lastBingoShoutAt?: number;
  activeClaim?: {
    cardId: string;
    playerName: string;
    phone?: string;
    claimedAt: number;
    serverClaimedAt?: unknown;
    status: 'pending' | 'verified' | 'rejected';
  } | null;
  nextRoundTime?: number | null;
  scheduledGameId?: string | null;
  cardPriceQ?: number;
  gameType?: 'tier-free' | 'tier-10' | 'tier-25' | 'tier-50' | 'tier-100' | 'multi';
  isProMode?: boolean;
  autoDraw?: boolean;
  autoDrawInterval?: number;
  autoDrawPausedByShout?: boolean;
}

export interface BingoCard {
  id: string;
  gameId: string;
  scheduledGameId?: string | null;
  scheduledGameTitle?: string | null;
  isProMode?: boolean;
  playerName: string;
  matrix: (number | null)[][];
  hash: string;
  createdAt: number;
  shoutedBingo?: boolean;
  shoutedAt?: number;
  winnerConfirmed?: boolean;
  phone?: string;
  location?: string;
  promoterCode?: string;
  tokenId?: string | null;
  cardNumber?: number;
  totalCards?: number;
  tierId?: string | null;
  tierName?: string | null;
  prizeLevel?: string | null;
  paymentStatus?: 'paid' | 'pending' | 'cortesia';
  paymentMethod?: 'efectivo' | 'online' | 'cortesia';
  paidAmount?: number;
  paidAt?: number;
  linkSent?: boolean;
  linkSentAt?: number | null;
  linkSentCount?: number;
  isOnline?: boolean;
  lastActiveAt?: number;
}

export interface BingoPromoter {
  id: string;
  promoterName: string;
  contact?: string;
  commission?: number;
  createdAt: number;
  active: boolean;
}

export interface BingoAccessToken {
  id: string;
  orderId: string;
  playerName: string;
  playerWhatsapp: string;
  tierId: string;
  tierName: string;
  prizeLevel: string;
  quantity: number;
  purchaseMode?: 'personal' | 'gift';
  gameId: string;
  scheduledGameId?: string | null;
  sessionResetAt: number;
  status: 'active' | 'used' | 'expired' | 'pending';
  paymentStatus?: 'paid' | 'pending' | 'cortesia';
  paidAt?: number | null;
  usedByDevice?: string | null;
  usedByCardId?: string | null;
  cardIds?: string[];
  firstUsedAt?: number | null;
  linkSent?: boolean;
  linkSentAt?: number | null;
  linkSentCount?: number;
  paymentMethod?: string;
  paidAmount?: number;
  unitPriceQ?: number;
  createdAt: number;
}

export interface BingoScheduledGame {
  id: string;
  title: string;
  scheduledAt: number;
  gameType: 'tier-free' | 'tier-10' | 'tier-25' | 'tier-50' | 'tier-100' | 'multi';
  tierName: string;
  cardPriceQ?: number;
  prizeHighlight?: string;
  status: 'scheduled' | 'live' | 'finished' | 'cancelled';
  isProMode?: boolean;
  autoDraw?: boolean;
  autoDrawInterval?: number;
  createdAt: number;
  createdBy?: string;
  notes?: string;
}

export interface BingoPlayerProfile {
  id: string;
  name: string;
  phone: string;
  email?: string;
  telegramChatId?: number | string;
  telegramUsername?: string;
  telegramFirstName?: string;
  webPushEnabled?: boolean;
  totalOrdersCount: number;
  totalSpentQ: number;
  lastPurchaseAt?: number;
  createdAt: number;
  updatedAt: number;
  notes?: string;
}
