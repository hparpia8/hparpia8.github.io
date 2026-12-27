// Turns the scroll motion on, and drives it in browsers without scroll-driven
// animations. Scrolling stays native. Without this file the page is static.
(() => {
  const root = document.documentElement
  const wanted = matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 20em) and (min-height: 33em)')
  const native = CSS.supports('animation-timeline: --scene') && CSS.supports('view-timeline: --scene block')
  let queued = false

  const apply = () => {
    root.classList.toggle('motion', wanted.matches)
    root.classList.toggle('scripted', wanted.matches && !native)
    update()
  }

  const update = () => {
    queued = false
    if (native || !wanted.matches) return
    const scenes = [...document.querySelectorAll('.scene')]
    const boxes = scenes.map((scene) => scene.getBoundingClientRect())
    scenes.forEach((scene, i) => {
      const p = (innerHeight - boxes[i].top) / (innerHeight + boxes[i].height)
      scene.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(4))
    })
  }

  const queue = () => {
    if (queued) return
    queued = true
    requestAnimationFrame(update)
  }

  apply()
  wanted.addEventListener('change', apply)
  if (native) return
  document.addEventListener('DOMContentLoaded', update)
  addEventListener('load', update)
  addEventListener('scroll', queue, { passive: true })
  addEventListener('resize', queue)
})()
