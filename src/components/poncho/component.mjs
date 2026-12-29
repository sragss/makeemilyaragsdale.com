import { createPonchoMotion } from './playback.mjs'

/** Define an SVG component using preloaded poses produced by the exporter. */
export function definePonchoMotion(poses, tag = 'poncho-motion') {
  if (customElements.get(tag)) return
  class PonchoMotion extends HTMLElement {
    #player = createPonchoMotion(poses)
    #art
    #timer = null
    #time = 0
    #elapsed = 0

    constructor() {
      super()
      const root = this.attachShadow({ mode: 'open' })
      root.innerHTML = '<style>:host{display:inline-block;aspect-ratio:505/487}svg{display:block;width:100%;height:100%}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 505 487" aria-hidden="true"></svg>'
      this.#art = root.querySelector('svg')
    }

    connectedCallback() {
      this.#paint()
      this.#schedule()
    }

    disconnectedCallback() {
      cancelAnimationFrame(this.#timer)
      this.#timer = null
      this.#time = 0
      this.#elapsed = 0
    }

    walk() { this.#command('walk') }
    nod() { this.#command('nod') }
    stop() { this.#command('stop') }

    get motionState() { return this.#player.state }

    #command(action) {
      const wasMoving = this.#player.moving
      this.#player[action]()
      if (!wasMoving && this.#player.moving) this.#paint()
      this.#schedule()
    }

    #paint() {
      this.#art.innerHTML = this.#player.pose.art
      this.dispatchEvent(new CustomEvent('motionframe', {
        detail: { state: this.motionState, sourceFrame: this.#player.pose.sourceFrame },
      }))
    }

    #schedule() {
      if (!this.isConnected || this.#timer !== null || !this.#player.moving) return
      this.#timer = requestAnimationFrame(this.#tick)
    }

    #tick = (now) => {
      this.#timer = null
      if (this.#time) this.#elapsed += Math.min(now - this.#time, 120)
      this.#time = now
      const step = 1000 * this.#player.secondsPerFrame
      if (this.#elapsed >= step) {
        while (this.#elapsed >= step && this.#player.moving) {
          this.#player.advance()
          this.#elapsed -= step
        }
        this.#paint()
      }
      if (!this.#player.moving) {
        this.#time = 0
        this.#elapsed = 0
      }
      this.#schedule()
    }
  }
  customElements.define(tag, PonchoMotion)
}
