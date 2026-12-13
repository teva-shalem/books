import type {HeadTags} from '@vuepress/types'
import {siteThemeColor} from './attrs'

const analytics: HeadTags = [
  ['script', {}, `
    (function () {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());

      const tag = document.createElement('script');
      tag.async = true;
      tag.src = 'https://www.googletagmanager.com/gtm.js?id=G-62G19LG16Y';
      document.head.append(tag);
    })();
  `],
]

export const head: HeadTags = [
  ['style', {}, `:root {
    --color-theme: ${siteThemeColor};
  }`],

  ['link', {rel: 'manifest', href: '/manifest.json'}],
  ['meta', {name: 'theme-color', content: siteThemeColor}],

  ['meta', {name: 'mobile-web-app-capable', content: 'yes'}],
  ['meta', {name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent'}],
  ['meta', {name: 'apple-mobile-web-app-title', content: 'טבעדינמיקה'}],
  ['link', {rel: 'apple-touch-icon', href: '/images/pwa/apple-touch-icon.png'}],

  ['meta', {name: 'msapplication-TileImage', content: '/images/pwa/icon-144x144.png'}],
  ['meta', {name: 'msapplication-TileColor', content: siteThemeColor}],

  ['link', {rel: 'icon', href: '/images/favicon.ico', sizes: '48x48'}],
  ['link', {rel: 'icon', href: '/images/pwa/icon-192x192.png', sizes: '192x192', type: 'image/png'}],
  ['link', {rel: 'icon', href: '/images/pwa/icon-512x512.png', sizes: '512x512', type: 'image/png'}],

  ...analytics,
]
