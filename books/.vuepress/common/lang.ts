export type Language = 'english' | 'hebrew'

const LANGUAGES = {
  english: {locale: 'en_IL', lang: 'en'},
  hebrew : {locale: 'he_IL', lang: 'he'},
}

export const getLocale = (language: Language) => {
  return LANGUAGES[language].locale
}
export const getLang = (language: Language) => {
  return LANGUAGES[language].lang
}
