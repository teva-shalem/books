import type {Router} from 'vuepress'

const TOUCH_SCROLL_THRESHOLD = 20
const CLOSING_CLASS = 'image-zoom-closing'

const loadZoomImage = (image: HTMLImageElement, enlarged: HTMLImageElement, caption: HTMLElement): boolean => {
  const {src, alt} = image

  enlarged.alt = alt
  caption.textContent = alt
  caption.hidden = !alt
  enlarged.src = src

  return true
}

const bindImageActivation = (openImage: (image: HTMLImageElement)=> void): void => {
  const getZoomImage = ({target}: Event): HTMLImageElement | undefined => {
    return target instanceof HTMLImageElement ? target : undefined
  }

  document.addEventListener('click', (event) => {
    const image = getZoomImage(event)
    if (image && !event.defaultPrevented)
      openImage(image)
  })

  document.addEventListener('keydown', (event) => {
    const image = getZoomImage(event)
    if (image && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      openImage(image)
    }
  })
}

const bindDialogDismissal = (dialog: HTMLDialogElement, caption: HTMLElement, dismiss: ()=> void): void => {
  let touchStartY: number | null = null

  dialog.addEventListener('click', (event) => {
    if (event.target !== caption) dismiss()
  })

  dialog.addEventListener('wheel', (event) => {
    if (event.deltaY && !event.ctrlKey) dismiss()
  }, {passive: true})

  dialog.addEventListener('touchstart', (event) => {
    touchStartY = event.touches.length === 1 ? event.touches[0].clientY : null
  }, {passive: true})

  dialog.addEventListener('touchmove', (event) => {
    if (touchStartY === null || event.touches.length !== 1) return
    if (Math.abs(event.touches[0].clientY - touchStartY) >= TOUCH_SCROLL_THRESHOLD) dismiss()
  }, {passive: true})

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault()
    dismiss()
  })

  dialog.addEventListener('close', () => {touchStartY = null})
}

export const handleZoom = (router: Router): void => {
  const dialog = document.getElementById('image-zoom')
  if (!(dialog instanceof HTMLDialogElement)) return

  const enlarged = dialog.querySelector('img')
  const caption = dialog.querySelector('figcaption')
  if (!enlarged || !caption) return

  let zoomEntry: string | null = null

  const dismiss = (): void => {
    if (!dialog.open || dialog.classList.contains(CLOSING_CLASS)) return
    dialog.classList.add(CLOSING_CLASS)

    const finish = (): void => {
      if (dialog.classList.contains(CLOSING_CLASS) && dialog.open) dialog.close()
    }

    const animations = dialog.getAnimations()
    if (animations.length === 0) {
      finish()
      return
    }

    const [fade] = animations
    void fade.finished.then(finish, finish)
  }

  bindDialogDismissal(dialog, caption, dismiss)
  bindImageActivation((image) => {
    if (dialog.open || zoomEntry) return
    if (!loadZoomImage(image, enlarged, caption)) return
    dialog.classList.remove(CLOSING_CLASS)
    dialog.showModal()

    const {state} = window.history
    window.history.pushState(state, '')
    zoomEntry = window.location.href
  })

  dialog.addEventListener('close', () => {
    if (!dialog.open && zoomEntry === window.location.href)
      window.history.back()
  })

  const closeForNavigation = (): void => {
    zoomEntry = null
    if (dialog.open)
      dialog.close()
  }

  window.addEventListener('popstate', () => {
    if (zoomEntry === window.location.href) {
      zoomEntry = null
      dismiss()
    } else {
      closeForNavigation()
    }
  })

  router.afterEach(() => {
    if (zoomEntry !== window.location.href) closeForNavigation()
  })
}
