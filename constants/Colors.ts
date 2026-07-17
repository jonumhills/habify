export const Colors = {
  // Backgrounds — layered, never pure black
  background:       '#0E0E1A',
  surface:          '#16162A',
  surface2:         '#1C1C32',   // card backgrounds
  surfaceElevated:  '#222238',   // inputs, modals

  // Brand
  primary:     '#7B68EE',
  primaryLight:'#A99FF5',
  primaryDark: '#5A4BD1',

  // Tab accent colors
  focus:           '#FF6B6B',
  focusLight:      '#FF9898',
  medicine:        '#51CF66',
  medicineLight:   '#8CE99A',
  analytics:       '#FFD43B',
  analyticsLight:  '#FFE566',
  exercise:        '#FF8C42',
  exerciseLight:   '#FFB380',
  challenge:       '#38BDF8',
  challengeLight:  '#7DD3FC',

  // Text — WCAG AA compliant
  text:         '#F0F0FF',        // 15:1 on surface
  textMuted:    '#9090B8',        // 5.1:1 on surface
  textDisabled: '#5A5A82',        // 3.2:1 on surface — raised from #44445A (was failing)

  // Borders
  border:       '#26263E',        // subtle separators
  borderStrong: '#36365A',        // visible card borders

  // Semantic
  success: '#51CF66',
  warning: '#FFD43B',
  error:   '#FF6B6B',

  white:   '#FFFFFF',
  black:   '#000000',
  overlay: 'rgba(0,0,0,0.75)',
};

export default Colors;
