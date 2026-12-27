/**
 * Live Market Data Provider & Store
 * Ingests live Polymarket-Kalshi matched pairs from Surf/Monid
 * plus built-in verified market data feeds.
 */

export const SNAPSHOT_MARKET_PAIRS = [
  {
    pairId: 'pair-fed-mar27-cut25',
    category: 'economics',
    confidence: 95,
    matchType: 'exact',
    question: 'Will the Fed decrease interest rates by 25 bps after the March 2027 meeting?',
    polymarket: {
      venue: 'polymarket',
      marketId: '0x8139036a2e0b369bc65e1f85c7857e22b0b9345964f1fa225b772a82f555c0b5',
      tokenId: '19781804393258198177641863164505049882400842598385213026395188425100058155396',
      title: 'Will the Fed decrease interest rates by 25 bps after the March 2027 meeting?',
      eventSlug: 'fed-decision-in-march-2027',
      volumeUsd: 84365.46,
      priceYes: 0.031,
      isActive: true
    },
    kalshi: {
      venue: 'kalshi',
      marketId: 'KXFEDDECISION-27MAR-C25',
      ticker: 'KXFEDDECISION-27MAR-C25',
      title: 'Will the Federal Reserve Cut rates by 25bps at their March 2027 meeting?',
      volumeContracts: 72655,
      openInterest: 57722,
      priceYes: 0.05,
      isActive: true
    }
  },
  {
    pairId: 'pair-fed-mar27-hold',
    category: 'economics',
    confidence: 95,
    matchType: 'exact',
    question: 'Will there be no change in Fed interest rates after the March 2027 meeting?',
    polymarket: {
      venue: 'polymarket',
      marketId: '0x473aa7f3b03f4bcb2fec9481ab6116e25e0a2cfbfb6781c01386e611427efc92',
      tokenId: '67062128334253757212001792228718415922525358311513927326764955603971264172359',
      title: 'Will there be no change in Fed interest rates after the March 2027 meeting?',
      eventSlug: 'fed-decision-in-march-2027',
      volumeUsd: 142406.29,
      priceYes: 0.325,
      isActive: true
    },
    kalshi: {
      venue: 'kalshi',
      marketId: 'KXFEDDECISION-27MAR-H0',
      ticker: 'KXFEDDECISION-27MAR-H0',
      title: 'Will the Federal Reserve Hike rates by 0bps at their March 2027 meeting?',
      volumeContracts: 71981,
      openInterest: 49461,
      priceYes: 0.37,
      isActive: true
    }
  },
  {
    pairId: 'pair-fed-jan27-hold',
    category: 'economics',
    confidence: 95,
    matchType: 'exact',
    question: 'Will there be no change in Fed interest rates after the January 2027 meeting?',
    polymarket: {
      venue: 'polymarket',
      marketId: '0xf6e7c89ec4b5d3c887ed9b70dfbcac9392e287367783ce475d32e8c16ed9f61c',
      tokenId: '63563009510989471204377539732457086916124654411092982704760023438039220215330',
      title: 'Will there be no change in Fed interest rates after the January 2027 meeting?',
      eventSlug: 'fed-decision-in-january-20260729233815502',
      volumeUsd: 2665112.69,
      priceYes: 0.09,
      isActive: true
    },
    kalshi: {
      venue: 'kalshi',
      marketId: 'KXFEDDECISION-27JAN-H0',
      ticker: 'KXFEDDECISION-27JAN-H0',
      title: 'Will the Federal Reserve Hike rates by 0bps at their January 2027 meeting?',
      volumeContracts: 1683952,
      openInterest: 755421,
      priceYes: 0.10,
      isActive: true
    }
  },
  {
    pairId: 'pair-fed-mar27-hike25',
    category: 'economics',
    confidence: 90,
    matchType: 'exact',
    question: 'Will the Fed increase interest rates by 25 bps after the March 2027 meeting?',
    polymarket: {
      venue: 'polymarket',
      marketId: '0xb1a8312921fde446e0a20c3c0a4f84add9b481e9ea720a638205fe3ebc94f581',
      tokenId: '13476507927314734838219675133168494984211470927473653618849401778599658635351',
      title: 'Will the Fed increase interest rates by 25 bps after the March 2027 meeting?',
      eventSlug: 'fed-decision-in-march-2027',
      volumeUsd: 220161.61,
      priceYes: 0.635,
      isActive: true
    },
    kalshi: {
      venue: 'kalshi',
      marketId: 'KXFEDDECISION-27MAR-H25',
      ticker: 'KXFEDDECISION-27MAR-H25',
      title: 'Will the Federal Reserve Hike rates by 25bps at their March 2027 meeting?',
      volumeContracts: 117172,
      openInterest: 80614,
      priceYes: 0.62,
      isActive: true
    }
  },
  {
    pairId: 'pair-fed-jan27-hike25',
    category: 'economics',
    confidence: 90,
    matchType: 'exact',
    question: 'Will the Fed increase interest rates by 25 bps after the January 2027 meeting?',
    polymarket: {
      venue: 'polymarket',
      marketId: '0x50642b28be893e8752649e9ae6d687558fc5dcfeeecd10713cf59ef6ea0edce4',
      tokenId: '58421987972100586826330616250690474504359298033602990223828098109695719571344',
      title: 'Will the Fed increase interest rates by 25 bps after the January 2027 meeting?',
      eventSlug: 'fed-decision-in-january-20260729233815502',
      volumeUsd: 3928250.16,
      priceYes: 0.90,
      isActive: true
    },
    kalshi: {
      venue: 'kalshi',
      marketId: 'KXFEDDECISION-27JAN-H25',
      ticker: 'KXFEDDECISION-27JAN-H25',
      title: 'Will the Federal Reserve Hike rates by 25bps at their January 2027 meeting?',
      volumeContracts: 2441447,
      openInterest: 1262161,
      priceYes: 0.89,
      isActive: true
    }
  },
  {
    pairId: 'pair-btc-100k-dec26',
    category: 'crypto',
    confidence: 90,
    matchType: 'exact',
    question: 'Will Bitcoin reach $100,000 by December 31, 2026?',
    polymarket: {
      venue: 'polymarket',
      marketId: '0xdaa4866bae18be58c5a79d2aeeffd035ec78f1bb49dbd88f72993997778a990f',
      tokenId: '56078938060096976448086754249497300447360333783952000147427828224794011030104',
      title: 'Will Bitcoin reach $100,000 by December 31, 2026?',
      eventSlug: 'what-price-will-bitcoin-hit-before-2027',
      volumeUsd: 2793712.47,
      priceYes: 0.0015,
      isActive: true
    },
    kalshi: {
      venue: 'kalshi',
      marketId: 'KXBTCMAXY-26DEC31-99999.99',
      ticker: 'KXBTCMAXY-26DEC31-99999.99',
      title: 'Will Bitcoin be above $99,999.99 by Dec 31, 2026 at 11:59 PM ET?',
      volumeContracts: 2202012,
      openInterest: 611382,
      priceYes: 0.01,
      isActive: true
    }
  },
  {
    pairId: 'pair-eth-3500-dec26',
    category: 'crypto',
    confidence: 90,
    matchType: 'exact',
    question: 'Will Ethereum reach $3,500 by December 31, 2026?',
    polymarket: {
      venue: 'polymarket',
      marketId: '0x42945ea5657d6f6e77969a06661b29d6f6295083d1ef3479b42efd90647c9dfc',
      tokenId: '114795982188663428564917597167716379346421811703835638076510302263064007011486',
      title: 'Will Ethereum reach $3,500 by December 31, 2026?',
      eventSlug: 'what-price-will-ethereum-hit-before-2027',
      volumeUsd: 671289.96,
      priceYes: 0.0015,
      isActive: true
    },
    kalshi: {
      venue: 'kalshi',
      marketId: 'KXETHMAXY-27JAN01-3500.00',
      ticker: 'KXETHMAXY-27JAN01-3500.00',
      title: 'Will Ethereum reach above $3500.00 by Jan 1, 2027 at 12:00AM?',
      volumeContracts: 750915,
      openInterest: 202920,
      priceYes: 0.01,
      isActive: true
    }
  }
];
