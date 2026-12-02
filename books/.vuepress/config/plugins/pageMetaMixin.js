export default {
  created() {
    if (this.$ssrContext && this.$page && this.$page.jsonLd) {
      const jsonLd = JSON.stringify(this.$page.jsonLd)
      this.$ssrContext.userHeadTags = `${
        this.$ssrContext.userHeadTags || ''
      }\n    <script type="application/ld+json">${jsonLd}</script>`
    }
  },
}
