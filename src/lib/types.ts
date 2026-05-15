export type Candle = {
  time: number
  open: number
  high: number
  low: number
  close: number
}

export type ConnectionState = 'idle' | 'connecting' | 'live' | 'reconnecting' | 'error'
