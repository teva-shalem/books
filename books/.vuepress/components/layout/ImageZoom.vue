<template>
  <dialog id="image-zoom" class="image-zoom" aria-label="תמונה מוגדלת"
          @click="onDialogClick"
          @wheel.passive="onWheel"
          @touchstart.passive="onTouchStart"
          @touchmove.passive="onTouchMove"
          @cancel.prevent="dismiss"
          @close="onClose">
    <figure>
      <img ref="enlarged" alt="" data-disable-zoom="" />
      <figcaption ref="caption" hidden />
    </figure>
  </dialog>
</template>

<script lang="ts">
const TOUCH_SCROLL_THRESHOLD = 20
const CLOSING_CLASS = 'image-zoom-closing'

export default {
  name: 'ImageZoom',

  data(): {
    stopZoom: (()=> void) | undefined
    zoomEntry: string | null
    touchStartY: number | null
  } {
    return {stopZoom: undefined, zoomEntry: null, touchStartY: null}
  },

  computed: {
    dialog(): HTMLDialogElement {
      return this.$el as HTMLDialogElement
    },
  },

  mounted() {
    const events = new AbortController()
    const {signal} = events
    document.addEventListener('click', this.onImageClick, {signal})
    document.addEventListener('keydown', this.onImageKeydown, {signal})
    window.addEventListener('popstate', this.onPopState, {signal})

    const removeRouteHook = this.$router.afterEach(() => {
      if (this.zoomEntry !== window.location.href) this.closeForNavigation()
    })

    this.stopZoom = () => {
      events.abort()
      removeRouteHook()
      this.closeForNavigation()
    }
  },

  beforeDestroy() {
    this.stopZoom?.()
  },

  methods: {
    onImageClick(event: MouseEvent): void {
      if (event.target instanceof HTMLImageElement && !event.defaultPrevented)
        this.openImage(event.target)
    },

    onImageKeydown(event: KeyboardEvent): void {
      if (event.target instanceof HTMLImageElement && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault()
        this.openImage(event.target)
      }
    },

    openImage(image: HTMLImageElement): void {
      const {dialog} = this
      if (dialog.open || this.zoomEntry) return

      const enlarged = this.$refs.enlarged as HTMLImageElement
      const caption = this.$refs.caption as HTMLElement
      const {src, alt} = image
      enlarged.alt = alt
      caption.textContent = alt
      caption.hidden = !alt
      enlarged.src = src
      dialog.classList.remove(CLOSING_CLASS)
      dialog.showModal()

      const {state} = window.history
      window.history.pushState(state, '')
      this.zoomEntry = window.location.href
    },

    onDialogClick(event: MouseEvent): void {
      if (event.target !== this.$refs.caption) this.dismiss()
    },

    onWheel(event: WheelEvent): void {
      if (event.deltaY && !event.ctrlKey) this.dismiss()
    },

    onTouchStart(event: TouchEvent): void {
      this.touchStartY = event.touches.length === 1 ? event.touches[0].clientY : null
    },

    onTouchMove(event: TouchEvent): void {
      const {touchStartY} = this
      if (touchStartY === null || event.touches.length !== 1) return
      if (Math.abs(event.touches[0].clientY - touchStartY) >= TOUCH_SCROLL_THRESHOLD) this.dismiss()
    },

    dismiss(): void {
      const {dialog} = this
      if (!dialog.open || dialog.classList.contains(CLOSING_CLASS)) return
      dialog.classList.add(CLOSING_CLASS)

      const finish = (): void => {
        if (dialog.classList.contains(CLOSING_CLASS) && dialog.open) dialog.close()
      }

      const [fade] = dialog.getAnimations()
      if (fade) void fade.finished.then(finish, finish)
      else finish()
    },

    onClose(): void {
      this.touchStartY = null
      if (!this.dialog.open && this.zoomEntry === window.location.href) window.history.back()
    },

    onPopState(): void {
      if (this.zoomEntry === window.location.href) {
        this.zoomEntry = null
        this.dismiss()
      } else {
        this.closeForNavigation()
      }
    },

    closeForNavigation(): void {
      this.zoomEntry = null
      if (this.dialog.open) this.dialog.close()
    },
  },
}
</script>

<style lang="scss" scoped>
:global(html:has(.image-zoom[open])) {
  overflow: hidden;
}

.image-zoom {
  display: none;
  grid-template-rows: minmax(0, 1fr);
  inset: 0;
  box-sizing: border-box;
  margin: 0;
  inline-size: 100%;
  block-size: 100%;
  max-inline-size: none;
  max-block-size: none;
  border: 0;
  padding: 1rem;
  background-color: rgba(0, 0, 0, 80%);
  color: #FFF;
  cursor: zoom-out;

  &[open] {
    display: grid;
  }

  &::backdrop {
    background-color: transparent;
  }

  figure {
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    justify-items: center;
    gap: 0.5rem;
    min-block-size: 0;
    margin: 0;
  }

  img {
    align-self: center;
    min-inline-size: 0;
    min-block-size: 0;
    max-inline-size: 100%;
    max-block-size: 100%;
    object-fit: contain;
    cursor: zoom-out;
    padding: 0.5rem;
    background-color: white;
  }

  figcaption {
    max-block-size: 30vh;
    overflow: auto;
    border-radius: 6px;
    padding: 0.6rem 1.5rem;
    background-color: rgba(0, 0, 0, 80%);
    font-size: 0.9rem;
    text-align: center;
    cursor: auto;
  }
}

@media (prefers-reduced-motion: no-preference) {
  $zoom-transition: 300ms cubic-bezier(0.2, 0, 0.2, 1);

  .image-zoom {
    opacity: 0;
    transition: $zoom-transition opacity;

    figure {
      transform: scale(0.94);
      transition: $zoom-transition transform;
    }

    &[open]:not(.image-zoom-closing) {
      opacity: 1;

      figure {
        transform: none;
      }
    }
  }

  @starting-style {
    .image-zoom[open]:not(.image-zoom-closing) {
      opacity: 0;

      figure {
        transform: scale(0.94);
      }
    }
  }
}
</style>
