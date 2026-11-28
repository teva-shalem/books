<template>
  <img :class="[{
         center,
         'disable-zoom'     : noZoom,
         'print-dont-center': printDontCenter,
         'print-fill'       : printFill,
       }]"
       :src="source"
       v-bind="responsiveAttrs"
       :alt="alt" />
</template>

<script lang="ts">
import type {PropType} from 'vue'

interface ImageWidths {
  small: number
  original: number
}

export default {
  name: 'Pic',

  props: {
    path           : {type: String, default: ''},
    widths         : {type: Object as PropType<ImageWidths>, default: undefined},
    url            : {type: String, default: ''},
    alt            : {type: String, default: ''},
    center         : {type: Boolean},
    noZoom         : {type: Boolean},
    printDontCenter: {type: Boolean},
    printFill      : {type: Boolean},
  },

  computed: {
    source(): string {
      return this.path ? this.$withBase(`/images/${this.path}`) : this.url
    },

    responsiveAttrs() {
      if (!this.widths || !this.path) return {}
      const {small, original} = this.widths
      const smallSource = this.source.replace(/(\.[^./]+)$/u, `-${small}$1`)
      return {
        'srcset'       : `${smallSource} ${small}w, ${this.source} ${original}w`,
        'sizes'        : '(min-width: 959px) 40vw, (min-width: 659px) 60vw, calc(100vw - 2em)',
        'data-zoom-src': this.source,
      }
    },
  },
}
</script>

<style lang="scss" scoped>
img {
  max-width: 100%;
}

.center {
  margin: 0 auto;
  display: block;
}

@media print {
  img {
    max-height: 55vh;
    display: block;
    margin-inline: auto;
  }

  .print-dont-center {
    margin-inline: 0;
  }

  .print-fill {
    max-height: 90vh;
  }
}
</style>
