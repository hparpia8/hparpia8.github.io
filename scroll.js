// Turns on the scroll motion written in styles.css. The browser runs that motion
// itself; nothing here runs while the page scrolls, except in browsers without
// scroll-driven animations. Without this file, or with reduced motion, the page
// is static.
(() => {
  const root = document.documentElement
  const wanted = matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 20em) and (min-height: 33em)')
  const native = CSS.supports('animation-timeline: view()') && CSS.supports('animation-range: exit-crossing 0% exit-crossing 100%')

  const toggle = () => {
    root.classList.toggle('motion', wanted.matches)
    root.classList.toggle('scripted', wanted.matches && !native)
  }
  toggle()
  root.classList.add('at-opening')

  addEventListener('DOMContentLoaded', () => {
    const opening = document.querySelector('.opening')
    const pin = document.querySelector('.pin')
    const scenes = [...document.querySelectorAll('.project')]
    if (!pin || !scenes.length) return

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
      if (!wanted.matches) return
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
      for (const { animation, endTime, from, length } of played) {
        const time = Math.min(1, Math.max(0, (scrollY - from) / length)) * endTime
        if (animation.currentTime !== time) animation.currentTime = time
      }
    }
    if (!native) {
      addEventListener('scroll', () => {
        if (queued || !wanted.matches) return
        queued = true
        requestAnimationFrame(play)
      }, { passive: true })
    }

    // The bar matches the opening's cream while the opening is under it.
    const height = getComputedStyle(root).getPropertyValue('--bar-height').trim()
    new IntersectionObserver(([entry]) => {
      root.classList.toggle('at-opening', entry.isIntersecting)
    }, { rootMargin: `-${height} 0px 0px` }).observe(opening)

    // A link reached by keyboard brings its own screen back into view.
    document.querySelector('main').addEventListener('focusin', (event) => {
      if (!wanted.matches || !event.target.matches(':focus-visible')) return
      const scene = scenes.findIndex((s) => s.contains(event.target))
      if (scene < 0 && !opening.contains(event.target)) return
      requestAnimationFrame(() => scrollTo({ top: Math.ceil(starts[scene] ?? 0), behavior: 'instant' }))
    })

    // Have every screenshot ready before its scene, not during it.
    const prepare = () => {
      if (!wanted.matches) return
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
