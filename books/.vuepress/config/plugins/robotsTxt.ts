/* eslint-disable camelcase */
import type {PluginTuple} from '@vuepress/types'
import type {Plugin} from 'vuepress-types'
import fs from 'fs'
import path from 'path'
import {siteUrl} from '../attrs'

const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml`

const plugin: Plugin = (options, ctx) => ({
  name     : 'robots-txt-plugin',
  generated: () => {
    const output = path.resolve(
      ctx.outDir,
      'robots.txt',
    )

    fs.writeFileSync(output, robotsTxt)
  },
})

export const robotsTxtPlugin = [plugin] as unknown as PluginTuple
