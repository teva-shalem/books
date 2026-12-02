import type {PageFrontmatter} from 'vuepress-types'
import {siteDescription, siteTitle} from './attrs'
import {Language} from '../common/lang'

export interface Frontmatter {
  permalink: string
  title: string
  subtitle?: string
  description: string
  author: string
  cover: string
  datePublished?: string | number
  series?: [string, number]
  language: Language
  meta?: Record<string, string>[]
}

const FRONTMATTER_DEFAULTS = {
  permalink  : '',
  language   : 'hebrew',
  title      : siteTitle,
  description: siteDescription,
  author     : 'דוד ישראל כהן',
  cover      : 'merkavah-logo.jpg',
} as const

export const buildFrontmatter = (frontmatter: Partial<Frontmatter>): PageFrontmatter & Frontmatter => {
  return {...FRONTMATTER_DEFAULTS, ...frontmatter}
}
