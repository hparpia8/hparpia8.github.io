// Turns on the scroll motion written in styles.css. The browser runs that motion
// itself; nothing here runs while the page scrolls, except in browsers without
// scroll-driven animations. Without this file, or with reduced motion, the page
// is static.
(() => {
  const root = document.documentElement
  const wanted = matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 20em) and (min-height: 33em)')
  const native = CSS.supports('animation-timeline: view()') && CSS.supports('animation-range: exit-crossing 0% exit-crossing 100%')

  // Kept here because reading wanted.matches while scrolling can swallow its
  // change event.
  let moving
  const toggle = () => {
    moving = wanted.matches
    root.classList.toggle('motion', moving)
    root.classList.toggle('scripted', moving && !native)
  }
  toggle()
  // The car waits for all its parts, so its wheels never show without it.
  root.classList.add('car-waits')

  // The bar, and the browser's own toolbar, match the cream opening while it is
  // under them.
  const metas = [...document.querySelectorAll('meta[name="theme-color"]')].map((el) => [el, el.content])
  const cream = getComputedStyle(root).getPropertyValue('--opening-ground').trim()
  const atOpening = (is) => {
    root.classList.toggle('at-opening', is)
    for (const [el, colour] of metas) el.content = is ? cream : colour
  }
  atOpening(true)

  addEventListener('DOMContentLoaded', () => {
    const opening = document.querySelector('.opening')
    const pin = document.querySelector('.pin')
    const scenes = [...document.querySelectorAll('.project')]
    if (!pin || !scenes.length) return

    const parts = [
      ...[...document.querySelectorAll('.car img')].map((img) => img.src),
      ...[...document.querySelectorAll('.wheel u')].map((el) => getComputedStyle(el).backgroundImage.slice(5, -2)),
    ].map((src) => Object.assign(new Image(), { src }).decode())
    // Shown anyway if a part fails or takes too long.
    Promise.race([Promise.allSettled(parts), new Promise((done) => setTimeout(done, 5000))])
      .then(() => root.classList.remove('car-waits'))

    for (const scene of scenes) {
      const ground = document.createElement('div')
      ground.className = 'ground'
      ground.append(document.createElement('div'))
      scene.prepend(ground)
    }

    // The page position where each scene pins, and the phone's starting drop:
    // always clear of the words, even when large text makes them tall.
    let starts = []
    let played = []
    const measure = () => {
      played = []
      if (!moving) return
      const bar = parseFloat(getComputedStyle(scenes[0].querySelector('.stage')).top)
      const screen = scenes[0].querySelector('.stage').offsetHeight
      starts = scenes.map((scene) => {
        const copy = scene.querySelector('.copy')
        const phone = scene.querySelector('.phone')
        scene.style.setProperty('--clear', `${copy.offsetTop + copy.offsetHeight + 32 - phone.offsetTop}px`)
        return scene.getBoundingClientRect().top + scrollY - bar
      })
      // A tall opening must still scroll into view before it pins.
      pin.style.setProperty('--stick', `${Math.min(bar, bar + screen - pin.offsetHeight)}px`)
      if (native) return
      played = document.getAnimations().flatMap((animation) => {
        const el = animation.effect.target
        const scene = scenes.findIndex((s) => s.contains(el))
        const range = root.classList.contains('scripted') && getComputedStyle(el).getPropertyValue(`--${animation.animationName}`)
        if (!range) return []
        const [from, to] = range.trim().split(/\s+/).map(Number)
        const { endTime } = animation.effect.getComputedTiming()
        return [{ animation, endTime, from: (starts[scene] ?? 0) + from * screen, length: (to - from) * screen }]
      })
      play()
    }

    // Browsers without scroll-driven animations: the same animations, set
    // straight to the page's position.
    let queued = false
    const play = () => {
      queued = false
      if (!moving) return
      for (const { animation, endTime, from, length } of played) {
        if (animation.playState === 'idle') continue
        const time = Math.min(1, Math.max(0, (scrollY - from) / length)) * endTime
        if (animation.currentTime !== time) animation.currentTime = time
      }
    }
    if (!native) {
      addEventListener('scroll', () => {
        if (queued || !moving) return
        queued = true
        requestAnimationFrame(play)
      }, { passive: true })
    }

    const height = getComputedStyle(root).getPropertyValue('--bar-height').trim()
    new IntersectionObserver(([entry]) => {
      atOpening(entry.isIntersecting)
    }, { rootMargin: `-${height} 0px 0px` }).observe(opening)

    // A project's link reached by keyboard brings its own screen back into view.
    document.querySelector('main').addEventListener('focusin', (event) => {
      if (!moving || !event.target.matches(':focus-visible')) return
      const scene = scenes.findIndex((s) => s.contains(event.target))
      if (scene < 0) return
      requestAnimationFrame(() => scrollTo({ top: Math.ceil(starts[scene]), behavior: 'instant' }))
    })

    // Have every screenshot ready before its scene, not during it.
    const prepare = () => {
      if (!moving) return
      for (const scene of scenes) {
        const img = scene.querySelector('img')
        img.loading = 'eager'
        img.decode().catch(() => {})
      }
    }

    measure()
    wanted.addEventListener('change', () => {
      toggle()
      measure()
    })
    new ResizeObserver(measure).observe(document.querySelector('main'))
    if (document.readyState === 'complete') prepare()
    else addEventListener('load', prepare)
  })
})()
