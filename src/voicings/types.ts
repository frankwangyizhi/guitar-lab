export type CagedShape = 'C' | 'A' | 'G' | 'E' | 'D';

export type Voicing = {
  /** 长度 6，按弦编号 0–5（0 = 低音 E）；null = 不弹 */
  frets: (number | null)[];
  /** 最低发声弦：根音所在弦，斜杠和弦则是低音所在弦 */
  rootString: number;
  shape?: CagedShape;
  barre?: { fret: number; fromString: number; toString: number };
};
