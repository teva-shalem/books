declare global {
  interface Window {
    gtag?(command: 'event', event: 'file_download', parameters: Record<string, string | (()=> void)>): void
  }

  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production'
      GITHUB_REPOSITORY?: `${string}/${string}`
    }
  }
}

export {}
