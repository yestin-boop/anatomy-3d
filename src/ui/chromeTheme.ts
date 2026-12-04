/** Status bar and theme-color follow the room on screen, not a static light/dark pair.
 *  Lab stays #12141A even when the system appearance is light. */

export const CHROME_THEME = {
  catalogLight: '#F3EFE6',
  catalogDark: '#1B1A17',
  lab: '#12141A',
  /** Bottom sheet. The home-indicator band uses this when a sheet is open,
   *  because iOS paints that band from theme-color outside the layout box. */
  labPanel: '#1C1F28',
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

/** Colour iOS uses for the home-indicator band. A sheet must match the panel,
 *  or the band stays lab and reads as a gap under the sheet. */
export function labGround(sheetOpen: boolean): string {
  return sheetOpen ? CHROME_THEME.labPanel : CHROME_THEME.lab
}

/** Book-read Learn and Quiz use the light reading sheet at every viewport height.
 *  The lab ground must not show around or below the column. */
export function chromeForBookRead(): ChromeTheme {
  return {
    themeColor: CHROME_THEME.catalogLight,
    statusBarStyle: 'default',
    colorScheme: 'light',
  }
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
