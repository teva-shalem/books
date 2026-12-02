/* eslint-disable camelcase */
import type {PluginTuple} from '@vuepress/types'
import type {Plugin} from 'vuepress-types'
import fs from 'fs'
import path from 'path'
import {siteThemeColor} from '../attrs'
import {getDirection, getLang} from '../../common/lang'

const icon = (size: `${number}x${number}`, maskable = false) => ({
  src    : `images/pwa/icon-${size}${maskable ? '-maskable' : ''}.png`,
  sizes  : size,
  type   : 'image/png',
  purpose: maskable ? 'maskable' : 'any',
})

const manifest = {
  name            : 'טבע שלם - טבעדינמיקה',
  short_name      : 'טבעדינמיקה',
  description     : 'מערכת יחסים מופלאה, יחידה וקדושה, של הקליפות עם הלב. של האור ההולך וחוזר',
  dir             : getDirection('hebrew'),
  lang            : getLang('hebrew'),
  theme_color     : siteThemeColor,
  background_color: siteThemeColor,
  display_override: ['minimal-ui', 'browser'],
  display         : 'browser',
  orientation     : 'any',
  scope           : './',
  start_url       : './',
  icons           : [
    icon('192x192'),
    icon('384x384'),
    icon('512x512'),
    icon('192x192', true),
    icon('512x512', true),
  ],
  screenshots: [
    {
      src        : 'images/pwa/screenshot-desktop.jpg',
      sizes      : '1376x768',
      type       : 'image/jpeg',
      form_factor: 'wide',
    },
    {
      src        : 'images/pwa/screenshot-mobile.jpg',
      sizes      : '768x1376',
      type       : 'image/jpeg',
      form_factor: 'narrow',
    },
  ],
}

const plugin: Plugin = (options, ctx) => ({
  name     : 'manifest-plugin',
  generated: () => {
    const output = path.resolve(
      ctx.outDir,
      'manifest.json',
    )

    fs.writeFileSync(
      output,
      // eslint-disable-next-line @typescript-eslint/no-magic-numbers
      JSON.stringify(manifest, null, 2),
    )
  },
})

export const manifestPlugin = [plugin] as unknown as PluginTuple
