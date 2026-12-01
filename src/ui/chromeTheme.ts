/** Status bar and theme-color follow the room on screen, not a static light/dark pair.
 *  Lab stays #12141A even when the system appearance is light. */

export const CHROME_THEME = {
  catalogLight: '#F3EFE6',
  catalogDark: '#1B1A17',
  lab: '#12141A',
} as const

export type ChromeRoom = 'catalog' | 'lab'

/** `default` is dark icons on an opaque bar. `black-translucent` is light icons.
 *  The light catalog must not use black-translucent: that bar blurs the title
 *  when the page behind it is a different colour. Dark rooms use it only with
 *  a matching page background, so the blur samples one flat colour. */
export type StatusBarStyle = 'default' | 'black-translucent'

export interface ChromeTheme {
  themeColor: string
  statusBarStyle: StatusBarStyle
  colorScheme: 'light' | 'dark'
}

export function chromeForRoom(room: ChromeRoom, darkCatalog: boolean): ChromeTheme {
  if (room === 'lab') {
    return {
      themeColor: CHROME_THEME.lab,
      statusBarStyle: 'black-translucent',
      colorScheme: 'dark',
    }
  }
  if (darkCatalog) {
    return {
      themeColor: CHROME_THEME.catalogDark,
      statusBarStyle: 'black-translucent',
      colorScheme: 'dark',
    }
  }
  return {
    themeColor: CHROME_THEME.catalogLight,
    statusBarStyle: 'default',
    colorScheme: 'light',
  }
}
