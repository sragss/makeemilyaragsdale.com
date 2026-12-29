/** Play whole-body poses on one clock. Every clip owns both of its join poses. */
export function createPonchoMotion(poses) {
  let clip = 'idle'
  let index = 0
  let walking = false
  let pendingNod = false

  function enter(next, frame = 0) {
    clip = next
    index = frame
  }

  return {
    get state() { return clip },
    get moving() { return clip !== 'idle' },
    get pose() { return clip === 'idle' ? poses.idle : poses[clip][index] },
    get secondsPerFrame() { return 1 / poses.fps },
    walk() {
      walking = true
      if (clip === 'idle') enter('lead')
    },
    nod() {
      if (clip === 'nod' || pendingNod) return
      pendingNod = true
      this.walk()
    },
    stop() {
      walking = false
      pendingNod = false
    },
    advance() {
      if (clip === 'idle') return
      if (clip === 'walk') {
        // The walking pose immediately before the port has already been
        // painted. The cue starts on the exact next pose in the stride.
        const next = (index + 1) % poses.walk.length
        if (!walking && next === poses.stopEnter) enter('stop')
        else if (pendingNod && next === poses.nodEnter) {
          pendingNod = false
          enter('nod')
        } else index = next
        return
      }
      if (index + 1 < poses[clip].length) {
        index++
        return
      }
      if (clip === 'lead' || clip === 'nod') {
        const exit = clip === 'lead' ? poses.leadExit : poses.nodExit
        const next = (exit + 1) % poses.walk.length
        if (!walking && next === poses.stopEnter) enter('stop')
        else if (pendingNod && next === poses.nodEnter) {
          pendingNod = false
          enter('nod')
        } else enter('walk', next)
      } else {
        enter(walking ? 'lead' : 'idle')
      }
    },
  }
}
