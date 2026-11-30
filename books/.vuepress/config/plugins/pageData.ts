import type {PluginTuple} from '@vuepress/types'
import type {Page, Plugin} from 'vuepress-types'
import {siteUrl} from '../attrs'

const addClass = ($page: Page): void => {
  if ($page.frontmatter.pageClass)
    return

  const cleanClass = ($page.frontmatter.permalink ?? '').replace(/\//g, '')

  if (cleanClass) {
    $page.frontmatter.pageClass = cleanClass
  }
}

const plugin: Plugin = () => ({
  name          : 'page-data-plugin',
  extendPageData: ($page: Page) => {
    const fm = $page.frontmatter
    fm.canonicalUrl = `${siteUrl}${fm.permalink}`

    addClass($page)
  },
})

export const pageDataPlugin = [plugin] as unknown as PluginTuple
