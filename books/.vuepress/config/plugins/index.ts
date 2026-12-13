import type {UserPlugins} from '@vuepress/types'

import {components, pwa, ts, siteUrl} from '../attrs'
import {pageMetaPlugin} from './pageMeta'
import {pageDataPlugin} from './pageData'
import {manifestPlugin} from './manifest'
import {robotsTxtPlugin} from './robotsTxt'

export const plugins: UserPlugins = [
  ['@vuepress/register-components', components],
  ['@vuepress/back-to-top'],
  ['vuepress-plugin-typescript', ts],
  ['@vuepress/pwa', pwa],
  ['vuepress-plugin-sitemap', {hostname: siteUrl, exclude: ['/404.html']}],
  pageDataPlugin,
  pageMetaPlugin,
  manifestPlugin,
  robotsTxtPlugin,
]
