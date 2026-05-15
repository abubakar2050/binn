export type MarketAsset = {
  id: string
  label: string
  symbol: string
  category: 'Forex' | 'OTC'
}

/** Deriv WebSocket symbols — public feed, no API key */
export const ASSETS: MarketAsset[] = [
  { id: 'eurusd', label: 'EUR/USD', symbol: 'frxEURUSD', category: 'Forex' },
  { id: 'gbpusd', label: 'GBP/USD', symbol: 'frxGBPUSD', category: 'Forex' },
  { id: 'usdjpy', label: 'USD/JPY', symbol: 'frxUSDJPY', category: 'Forex' },
  { id: 'audusd', label: 'AUD/USD', symbol: 'frxAUDUSD', category: 'Forex' },
  { id: 'usdcad', label: 'USD/CAD', symbol: 'frxUSDCAD', category: 'Forex' },
  { id: 'gbpjpy', label: 'GBP/JPY', symbol: 'frxGBPJPY', category: 'Forex' },
  { id: 'eurjpy', label: 'EUR/JPY', symbol: 'frxEURJPY', category: 'Forex' },
  { id: 'nzdjpy', label: 'NZD/JPY', symbol: 'frxNZDJPY', category: 'Forex' },
  { id: 'r10', label: 'Volatility 10 Index', symbol: 'R_10', category: 'OTC' },
  { id: 'r25', label: 'Volatility 25 Index', symbol: 'R_25', category: 'OTC' },
  { id: 'r50', label: 'Volatility 50 Index', symbol: 'R_50', category: 'OTC' },
  { id: 'r75', label: 'Volatility 75 Index', symbol: 'R_75', category: 'OTC' },
  { id: 'r100', label: 'Volatility 100 Index', symbol: 'R_100', category: 'OTC' },
]

export function getAssetById(id: string): MarketAsset | undefined {
  return ASSETS.find((a) => a.id === id)
}
