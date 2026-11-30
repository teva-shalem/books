<template>
  <span class="pic" :data-print-caption="alt.trim() || null">
    <img class="pic-image" :class="[{
           center,
           'print-dont-center': printDontCenter,
           'print-fill'       : printFill,
         }]"
         :src="source"
         v-bind="{...$attrs, ...responsiveAttrs, ...zoomAttrs}"
         :alt="alt" />
  </span>
</template>

<script lang="ts">
import type {PropType} from 'vue'

interface ImageWidths {
  small: number
  original: number
}

export default {
  name        : 'Pic',
  inheritAttrs: false,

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
        srcset: `${smallSource} ${small}w, ${this.source} ${original}w`,
        sizes : '(min-width: 959px) 40vw, (min-width: 659px) 60vw, calc(100vw - 2em)',
      }
    },

    zoomAttrs() {
      return this.noZoom || 'data-disable-zoom' in this.$attrs
        ? {'data-disable-zoom': ''}
        : {
          'tabindex'     : 0,
          'role'         : 'button',
          'aria-haspopup': 'dialog' as const,
        }
    },
  },
}
</script>

<style lang="scss" scoped>
.pic {
  display: contents;
}

img {
  max-width: 100%;
  pointer-events: none;

  &:not([data-disable-zoom]) {
    cursor: zoom-in;
    pointer-events: all;
  }
}

.center {
  margin: 0 auto;
  display: block;
}

@media print {
  .pic[data-print-caption] {
    display: flow-root;
    break-inside: avoid;

    > .pic-image {
      break-after: avoid;
    }

    &::after {
      display: block;
      break-before: avoid;
      break-inside: avoid;
      margin-block-start: 0.25em;
      font-size: 10pt;
      line-height: 1.35;
      text-align: center;
      white-space: normal;
      overflow-wrap: anywhere;
      content: attr(data-print-caption);
    }
  }

  .pic[data-print-caption]:has(> .print-dont-center) {
    width: fit-content;
    max-width: 100%;
  }

  img {
    max-height: 55vh;
    display: block;
    margin-inline: auto;
  }

  .print-dont-center {
    margin-inline: 0;
  }

  .print-fill {
    max-height: 87.2vh;
  }
}
</style>
