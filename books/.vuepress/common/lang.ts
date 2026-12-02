export type Language = 'english' | 'hebrew'

const LANGUAGES = {
  english: {locale: 'en_IL', lang: 'en', dir: 'ltr'},
  hebrew : {locale: 'he_IL', lang: 'he', dir: 'rtl'},
}

export const getLocale = (language: Language) => {
  return LANGUAGES[language].locale
}
export const getLang = (language: Language) => {
  return LANGUAGES[language].lang
}
export const getDirection = (language: Language) => {
  return LANGUAGES[language].dir
}
