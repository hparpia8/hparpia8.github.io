// The scroll motion described in styles.css. Scrolling itself stays native;
// without this file, or with reduced motion, the page is static.
(() => {
  const root = document.documentElement
  const wanted = matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 20em) and (min-height: 33em)')
  const wide = matchMedia('(min-width: 56rem)')

  root.classList.toggle('motion', wanted.matches)

  // How far x is through from..to, eased at both ends.
  const ease = (x, from, to) => {
    const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
    return t * t * (3 - 2 * t)
  }

  addEventListener('DOMContentLoaded', () => {
    const main = document.querySelector('main')
    const opening = document.querySelector('.opening')
    const hero = opening && opening.querySelector('.wrap')
    const projects = document.querySelector('.projects')
    if (!hero || !projects) return

    // One ground behind all the projects: a layer per app, faded in over the last.
    const ground = document.createElement('div')
    const backdrop = document.createElement('div')
    ground.className = 'ground'
    backdrop.className = 'backdrop'
    ground.append(backdrop)
    projects.prepend(ground)

    const scenes = [...projects.querySelectorAll('.project')].map((el) => {
      const layer = document.createElement('div')
      layer.style.background = `var(--${el.getAttribute('aria-labelledby')}-ground)`
      backdrop.append(layer)
      return { el, layer, stage: el.querySelector('.stage'), copy: el.querySelector('.copy'), phone: el.querySelector('.phone') }
    })

    const written = new Map()
    const write = (el, opacity, y = 0, scale = 1) => {
      const next = `${opacity.toFixed(3)} ${y.toFixed(2)} ${scale.toFixed(4)}`
      if (written.get(el) === next) return
      written.set(el, next)
      el.style.opacity = opacity.toFixed(3)
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
      el.style.pointerEvents = opacity < 0.1 ? 'none' : ''
    }

    // Sizes are read here and nowhere else, so no frame waits for layout. They
    // don't change when a phone's browser bar hides, so nothing jumps then.
    let bar = 0
    let screen = 1
    const measure = () => {
      bar = parseFloat(getComputedStyle(scenes[0].stage).top)
      screen = scenes[0].stage.offsetHeight
      opening.style.top = `${Math.min(bar, bar + screen - opening.offsetHeight)}px`
      const top = projects.getBoundingClientRect().top + scrollY - bar
      for (const s of scenes) {
        s.start = top + s.el.offsetTop
        s.pinned = s.el.offsetHeight - screen
        s.drop = s.copy.offsetTop + s.copy.offsetHeight + 32 - s.phone.offsetTop
      }
    }

    // Phones and words move only while their screen is pinned. While a screen
    // travels with the page, only opacity changes.
    const draw = (y) => {
      const first = scenes[0].start
      write(hero, 1 - ease(y, first * 0.1, first * 0.75), 0, 1 - 0.12 * ease(y, 0, first))
      scenes.forEach((s, i) => {
        const arriving = (y - s.start) / screen + 1
        const p = (y - s.start) / s.pinned
        const shown = i ? ease(arriving, 0.5, 0.9) : 1
        s.layer.style.willChange = s.copy.style.willChange = s.phone.style.willChange =
          arriving > -0.5 && p < 1 + screen / s.pinned ? 'transform, opacity' : ''
        write(s.layer, i ? ease(arriving, 0.08, 0.55) : 1)
        if (wide.matches) {
          write(s.copy, shown * (1 - ease(p, 0.8, 1)))
          const up = ease(p, -0.05, 0.6)
          write(s.phone, 1, (1 - up) * screen * 0.14, 0.86 + 0.14 * up)
        } else {
          const away = ease(p, 0.15, 0.4)
          write(s.copy, shown * (1 - away), away * -32)
          write(s.phone, 1, (1 - ease(p, 0.15, 0.85)) * s.drop)
        }
      })
    }

    // Glide to where the page is: this evens out a mouse wheel's steps. The loop
    // stops as soon as it arrives.
    let at = scrollY
    let last = 0
    let frame = 0
    const step = (now) => {
      const gap = scrollY - at
      const near = Math.abs(gap) < 0.3 || Math.abs(gap) > screen * 1.5
      at = near ? scrollY : at + gap * (1 - Math.exp(-Math.min(50, last ? now - last : 16) / 70))
      last = now
      draw(at)
      frame = near ? 0 : requestAnimationFrame(step)
      if (near) last = 0
    }
    const wake = () => {
      if (wanted.matches && !frame) frame = requestAnimationFrame(step)
    }
    const settle = () => {
      measure()
      at = scrollY
      draw(at)
    }

    const apply = () => {
      root.classList.toggle('motion', wanted.matches)
      if (wanted.matches) return settle()
      cancelAnimationFrame(frame)
      frame = last = 0
      written.clear()
      opening.style.top = ''
      for (const el of [hero, ...scenes.flatMap((s) => [s.copy, s.phone])]) el.removeAttribute('style')
    }

    // Have every screenshot ready before its scene, not during it.
    const prepare = () => {
      if (!wanted.matches) return
      for (const img of projects.querySelectorAll('img')) {
        img.loading = 'eager'
        img.decode().catch(() => {})
      }
    }

    // A link reached by keyboard brings its own screen back into view.
    const reveal = (event) => {
      if (!wanted.matches || !event.target.matches(':focus-visible')) return
      const scene = scenes.find((s) => s.el.contains(event.target))
      if (!scene && !opening.contains(event.target)) return
      requestAnimationFrame(() => {
        scrollTo({ top: scene ? Math.ceil(scene.start) : 0, behavior: 'instant' })
        settle()
      })
    }

    apply()
    wanted.addEventListener('change', apply)
    new ResizeObserver(() => wanted.matches && settle()).observe(main)
    addEventListener('scroll', wake, { passive: true })
    main.addEventListener('focusin', reveal)
    if (document.readyState === 'complete') prepare()
    else addEventListener('load', prepare)
  })
})()
