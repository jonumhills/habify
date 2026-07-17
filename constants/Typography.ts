import { TextStyle } from 'react-native';

export const Typography: Record<string, TextStyle> = {
  display: { fontSize: 40, fontWeight: '900', lineHeight: 44, letterSpacing: -1 },
  h1:      { fontSize: 32, fontWeight: '800', lineHeight: 38, letterSpacing: -0.5 },
  h2:      { fontSize: 24, fontWeight: '700', lineHeight: 30 },
  h3:      { fontSize: 20, fontWeight: '700', lineHeight: 26 },
  body1:   { fontSize: 16, fontWeight: '400', lineHeight: 24 },
  body2:   { fontSize: 14, fontWeight: '400', lineHeight: 20 },
  label:   { fontSize: 12, fontWeight: '700', lineHeight: 16, letterSpacing: 1, textTransform: 'uppercase' },
  caption: { fontSize: 11, fontWeight: '500', lineHeight: 15, letterSpacing: 0.2 },
};
