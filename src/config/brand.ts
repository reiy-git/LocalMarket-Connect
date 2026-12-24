import logoLight from '../assets/brand/logo.svg'
import logoDark from '../assets/brand/logo-dark.svg'

export const brand = {
  productName: 'LocalMarket Connect',
  shortName: 'localmarket',
  accentName: 'connect',
  tagline: 'Local commerce, made dependable.',
  colors: {
    primary: '#1d633a',
    sidebar: '#143c28',
    accent: '#9fdf85',
  },
  assets: {
    logo: logoLight,
    logoDark,
    favicon: '/favicon.svg',
  },
} as const
