import { useState, useRef, useEffect } from 'react'
import './App.css'

const SIZE = 8
const TOTAL_CANDIES = SIZE * SIZE
const CANDIES = ['🍬', '🍭', '🍫', '🍊', '🍏', '🍇']

function randomCandy() {
  return CANDIES[Math.floor(Math.random() * CANDIES.length)]
}


// Détection des alignements pouvant créer des bonbons spéciaux.
// Cette fonction ne modifie pas le plateau.

const SPECIAL_SEPARATOR = "::NJOKA::"

function getCandyColor(candy) {
  if (!candy) return null
  return candy.split(SPECIAL_SEPARATOR)[0]
}

function getSpecialType(candy) {
  if (!candy || !candy.includes(SPECIAL_SEPARATOR)) {
    return null
  }

  return candy.split(SPECIAL_SEPARATOR)[1] || null
}

function createSpecialCandy(color, type) {
  return `${getCandyColor(color)}${SPECIAL_SEPARATOR}${type}`
}


function detectSpecialCandidates(board) {
  const candidates = []

  function scanLine(indices, orientation) {
    let start = 0

    while (start < indices.length) {
      const candy = board[indices[start]]

      if (!candy) {
        start++
        continue
      }

      const color = getCandyColor(candy)
      let end = start + 1

      while (
        end < indices.length &&
        board[indices[end]] &&
        getCandyColor(board[indices[end]]) === color
      ) {
        end++
      }

      const length = end - start

      if (length >= 4) {
        candidates.push({
          candy: color,
          length,
          orientation,
          indices: indices.slice(start, end),
          kind: length >= 5 ? "color-bomb" : "striped"
        })
      }

      start = end
    }
  }

  for (let row = 0; row < SIZE; row++) {
    const indices = []

    for (let col = 0; col < SIZE; col++) {
      indices.push(row * SIZE + col)
    }

    scanLine(indices, "horizontal")
  }

  for (let col = 0; col < SIZE; col++) {
    const indices = []

    for (let row = 0; row < SIZE; row++) {
      indices.push(row * SIZE + col)
    }

    scanLine(indices, "vertical")
  }

  return candidates
}



function findMatches(board) {
  const matches = new Set()

  for (let row = 0; row < SIZE; row++) {
    let col = 0

    while (col < SIZE) {
      const candy = board[row * SIZE + col]

      if (!candy) {
        col++
        continue
      }

      const color = getCandyColor(candy)
      let end = col + 1

      while (
        end < SIZE &&
        board[row * SIZE + end] &&
        getCandyColor(board[row * SIZE + end]) === color
      ) {
        end++
      }

      if (end - col >= 3) {
        for (let c = col; c < end; c++) {
          matches.add(row * SIZE + c)
        }
      }

      col = end
    }
  }

  for (let col = 0; col < SIZE; col++) {
    let row = 0

    while (row < SIZE) {
      const candy = board[row * SIZE + col]

      if (!candy) {
        row++
        continue
      }

      const color = getCandyColor(candy)
      let end = row + 1

      while (
        end < SIZE &&
        board[end * SIZE + col] &&
        getCandyColor(board[end * SIZE + col]) === color
      ) {
        end++
      }

      if (end - row >= 3) {
        for (let r = row; r < end; r++) {
          matches.add(r * SIZE + col)
        }
      }

      row = end
    }
  }

  return matches
}


function areNeighbors(first, second) {
  if (first === second) return false

  const row1 = Math.floor(first / SIZE)
  const col1 = first % SIZE
  const row2 = Math.floor(second / SIZE)
  const col2 = second % SIZE

  return (
    (row1 === row2 && Math.abs(col1 - col2) === 1) ||
    (col1 === col2 && Math.abs(row1 - row2) === 1)
  )
}

function swapCandies(board, first, second) {
  const nextBoard = [...board]

  const temp = nextBoard[first]
  nextBoard[first] = nextBoard[second]
  nextBoard[second] = temp

  return nextBoard
}

function hasValidMove(board) {
  // Un plateau contenant déjà une combinaison n'est pas stable.
  // Ne jamais confondre cette combinaison avec un mouvement valide.
  if (findMatches(board).size > 0) {
    return false
  }

  for (let index = 0; index < TOTAL_CANDIES; index++) {
    const neighbors = []

    if (index % SIZE < SIZE - 1) {
      neighbors.push(index + 1)
    }

    if (index + SIZE < TOTAL_CANDIES) {
      neighbors.push(index + SIZE)
    }

    for (const neighbor of neighbors) {
      const swapped = swapCandies(board, index, neighbor)

      const createsMatch = findMatches(swapped).size > 0
      const activatesSpecial = [index, neighbor].some(
        position => Boolean(getSpecialType(swapped[position]))
      )

      if (createsMatch || activatesSpecial) {
        return true
      }
    }
  }

  return false
}

function generateBoard() {
  let board

  // Génère un plateau sans combinaison immédiate.
  // Il doit également posséder au moins un mouvement valide.
  for (let attempt = 0; attempt < 2000; attempt++) {
    board = Array(TOTAL_CANDIES).fill(null)

    for (let index = 0; index < TOTAL_CANDIES; index++) {
      const row = Math.floor(index / SIZE)
      const col = index % SIZE

      let choices = [...CANDIES]

      // Éviter trois bonbons identiques horizontalement
      if (
        col >= 2 &&
        board[index - 1] === board[index - 2]
      ) {
        choices = choices.filter(
          candy => candy !== board[index - 1]
        )
      }

      // Éviter trois bonbons identiques verticalement
      if (
        row >= 2 &&
        board[index - SIZE] === board[index - SIZE * 2]
      ) {
        choices = choices.filter(
          candy => candy !== board[index - SIZE]
        )
      }

      board[index] =
        choices[Math.floor(Math.random() * choices.length)]
    }

    if (
      findMatches(board).size === 0 &&
      hasValidMove(board)
    ) {
      return board
    }
  }

  // Secours déterministe : six couleurs, aucune combinaison
  // immédiate et un mouvement valide garanti.
  board = Array.from(
    { length: TOTAL_CANDIES },
    (_, index) => {
      const row = Math.floor(index / SIZE)
      const col = index % SIZE
      return CANDIES[(row + col) % CANDIES.length]
    }
  )

  // Préparer une combinaison qui apparaîtra après un échange.
  // Le plateau initial reste sans combinaison.
  board[0] = CANDIES[0]
  board[1] = CANDIES[1]
  board[2] = CANDIES[0]
  board[SIZE + 1] = CANDIES[0]

  if (
    findMatches(board).size !== 0 ||
    !hasValidMove(board)
  ) {
    throw new Error(
      "Impossible de construire un plateau initial valide."
    )
  }

  return board
}

/* ===== NJOKA CANDY : CHUTE PROPORTIONNELLE ===== */

function applyGravity(board, origins) {
  const nextBoard = Array(TOTAL_CANDIES).fill(null)
  const nextOrigins = Array(TOTAL_CANDIES).fill(null)

  for (let col = 0; col < SIZE; col++) {
    let writeRow = SIZE - 1

    // Descendre les bonbons existants
    for (let row = SIZE - 1; row >= 0; row--) {
      const index = row * SIZE + col

      if (board[index]) {
        const targetIndex = writeRow * SIZE + col

        nextBoard[targetIndex] = board[index]
        nextOrigins[targetIndex] = origins[index]

        writeRow--
      }
    }

    // Nouveaux bonbons arrivant du haut du plateau
    for (let row = writeRow; row >= 0; row--) {
      const targetIndex = row * SIZE + col

      nextBoard[targetIndex] = randomCandy()
      nextOrigins[targetIndex] = {
        sourceRow: -1,
      }
    }
  }

  return {
    board: nextBoard,
    origins: nextOrigins,
  }
}

/* ===== NJOKA CANDY : CASCADES SEQUENTIELLES ===== */


function processCascades(initialBoard, forcedSpecialIndices = []) {
  const matches = findMatches(initialBoard)
  const candidates = detectSpecialCandidates(initialBoard)

  forcedSpecialIndices.forEach(index => matches.add(index))

  if (matches.size === 0) {
    return null
  }

  // Activation en chaîne des bonbons spéciaux déjà présents.
  const activated = new Set()
  const activatedSpecials = []
  const queue = [...matches]

  while (queue.length > 0) {
    const index = queue.shift()

    if (activated.has(index)) continue
    activated.add(index)

    const candy = initialBoard[index]
    const type = getSpecialType(candy)
    const color = getCandyColor(candy)

    if (!type) continue

    activatedSpecials.push({ type, index })

    const addIndex = target => {
      if (target < 0 || target >= TOTAL_CANDIES) return

      if (!matches.has(target)) {
        matches.add(target)
        queue.push(target)
      }
    }

    if (type === "stripe-h") {
      const row = Math.floor(index / SIZE)

      for (let col = 0; col < SIZE; col++) {
        addIndex(row * SIZE + col)
      }
    } else if (type === "stripe-v") {
      const col = index % SIZE

      for (let row = 0; row < SIZE; row++) {
        addIndex(row * SIZE + col)
      }
    } else if (type === "color-bomb") {
      for (let target = 0; target < TOTAL_CANDIES; target++) {
        if (
          initialBoard[target] &&
          getCandyColor(initialBoard[target]) === color
        ) {
          addIndex(target)
        }
      }
    }
  }

  // Créer les spéciaux issus de la combinaison validée.
  const preservedSpecials = new Map()
  const usedAnchors = new Set()

  for (const candidate of candidates) {
    // Évite de recréer un spécial à partir d'un alignement
    // contenant déjà un bonbon spécial.
    if (
      candidate.indices.some(index =>
        getSpecialType(initialBoard[index])
      )
    ) {
      continue
    }

    const anchorPosition = Math.floor(candidate.indices.length / 2)
    let anchor = candidate.indices[anchorPosition]

    if (usedAnchors.has(anchor)) {
      anchor = candidate.indices.find(index =>
        !usedAnchors.has(index) && matches.has(index)
      )
    }

    if (anchor === undefined || usedAnchors.has(anchor)) {
      continue
    }

    usedAnchors.add(anchor)

    const specialType =
      candidate.kind === "color-bomb"
        ? "color-bomb"
        : candidate.orientation === "horizontal"
          ? "stripe-h"
          : "stripe-v"

    preservedSpecials.set(
      anchor,
      createSpecialCandy(candidate.candy, specialType)
    )
  }

  // Les cellules retenues deviennent des spéciaux au lieu
  // d'être éliminées.
  preservedSpecials.forEach((special, index) => {
    matches.delete(index)
  })

  const board = [...initialBoard]

  let origins = board.map((candy, index) =>
    candy
      ? { sourceRow: Math.floor(index / SIZE) }
      : null
  )

  const matchedCandies = []

  matches.forEach(index => {
    matchedCandies.push({
      index,
      candy: getCandyColor(board[index]),
    })

    board[index] = null
    origins[index] = null
  })

  // Insérer les bonbons spéciaux conservés.
  preservedSpecials.forEach((special, index) => {
    board[index] = special
  })

  const gravityResult = applyGravity(board, origins)

  const fallMoves = {}

  gravityResult.board.forEach((candy, index) => {
    if (!candy || !gravityResult.origins[index]) return

    const targetRow = Math.floor(index / SIZE)
    const sourceRow = gravityResult.origins[index].sourceRow
    const offset = sourceRow - targetRow

    if (offset !== 0) {
      fallMoves[index] = {
        offset,
        duration: Math.min(
          0.65,
          Math.max(0.12, Math.abs(offset) * 0.12)
        ),
      }
    }
  })

  return {
    board: gravityResult.board,
    points: matches.size * 10,
    matchedCandies,
    fallMoves,
    activatedSpecials,
    matchSize: Math.max(
      3,
      ...candidates.map(candidate => candidate.indices.length)
    ),
  }
}


function shuffleBoard(board) {
  // Conserver exactement les bonbons originaux.
  const originalBoard = [...board]

  // Rechercher une nouvelle disposition sans combinaison
  // immédiate et avec au moins un mouvement valide.
  for (let attempt = 0; attempt < 5000; attempt++) {
    const nextBoard = [...originalBoard]

    // Mélange Fisher-Yates.
    for (let i = nextBoard.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))

      ;[nextBoard[i], nextBoard[j]] = [
        nextBoard[j],
        nextBoard[i],
      ]
    }

    const hasChanged = nextBoard.some(
      (candy, index) => candy !== originalBoard[index]
    )

    if (
      hasChanged &&
      findMatches(nextBoard).size === 0 &&
      hasValidMove(nextBoard)
    ) {
      return {
        board: nextBoard,
        success: true,
      }
    }
  }

  // Échec explicite : aucun bonbon n'est perdu.
  return {
    board: originalBoard,
    success: false,
  }
}

// ===== SONS NJOKA CANDY : AUDIO LOCAL HORS LIGNE =====
let candyAudioContext = null
let candySoundEnabled = true
let candyEffectsGainNode = null
let candyMusicGainNode = null
let candyEffectsVolume = 0.80
let candyMusicVolume = 0.75

// Bus audio commun : compression douce et gain de sortie maîtrisé.
let candyMasterCompressorNode = null
let candyMasterOutputGainNode = null

function getCandyMasterOutput(ctx) {
  if (
    !candyMasterCompressorNode ||
    candyMasterCompressorNode.context !== ctx ||
    !candyMasterOutputGainNode ||
    candyMasterOutputGainNode.context !== ctx
  ) {
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.setValueAtTime(-16, ctx.currentTime)
    compressor.knee.setValueAtTime(16, ctx.currentTime)
    compressor.ratio.setValueAtTime(4, ctx.currentTime)
    compressor.attack.setValueAtTime(0.004, ctx.currentTime)
    compressor.release.setValueAtTime(0.22, ctx.currentTime)

    const outputGain = ctx.createGain()
    outputGain.gain.setValueAtTime(1.18, ctx.currentTime)

    compressor.connect(outputGain)
    outputGain.connect(ctx.destination)

    candyMasterCompressorNode = compressor
    candyMasterOutputGainNode = outputGain
  }

  return candyMasterCompressorNode
}


function playCandySound(kind = 'match') {
  if (!candySoundEnabled) return

  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext

    if (!AudioContextClass) return

    if (!candyAudioContext) {
      candyAudioContext = new AudioContextClass()
    }

    const ctx = candyAudioContext

    if (ctx.state === 'suspended') {
      ctx.resume()
    }

    // Signatures sonores différenciées selon l'événement.
    const sounds = {
      select: {
        notes: [660],
        wave: 'sine',
        volume: 0.045,
        duration: 0.09,
        spacing: 0,
      },
      invalid: {
        notes: [165, 130],
        wave: 'square',
        volume: 0.035,
        duration: 0.11,
        spacing: 0.07,
      },
      swap: {
        notes: [392, 523],
        wave: 'sine',
        volume: 0.045,
        duration: 0.12,
        spacing: 0.06,
      },
      match: {
        notes: [523.25, 659.25, 783.99],
        wave: 'triangle',
        volume: 0.055,
        duration: 0.15,
        spacing: 0.055,
      },
      cascade: {
        notes: [659.25, 880, 1046.5],
        wave: 'triangle',
        volume: 0.06,
        duration: 0.17,
        spacing: 0.045,
      },
      matchFour: {
        notes: [587.33, 739.99, 880, 1174.66],
        wave: 'triangle',
        volume: 0.06,
        duration: 0.16,
        spacing: 0.045,
      },
      matchFive: {
        notes: [523.25, 659.25, 783.99, 1046.5, 1318.5],
        wave: 'sine',
        volume: 0.07,
        duration: 0.19,
        spacing: 0.045,
      },
      specialStripeH: {
        notes: [440, 660, 880, 1174.66],
        wave: 'sawtooth',
        volume: 0.045,
        duration: 0.13,
        spacing: 0.035,
      },
      specialStripeV: {
        notes: [392, 587.33, 783.99, 1174.66],
        wave: 'triangle',
        volume: 0.05,
        duration: 0.15,
        spacing: 0.04,
      },
      specialColorBomb: {
        notes: [261.63, 523.25, 783.99, 1046.5, 1567.98],
        wave: 'sine',
        volume: 0.075,
        duration: 0.22,
        spacing: 0.055,
      },
      missionReward: {
        notes: [659.25, 783.99, 987.77],
        wave: 'sine',
        volume: 0.055,
        duration: 0.17,
        spacing: 0.07,
      },
      dailyBonus: {
        notes: [523.25, 783.99, 1046.5, 1318.5],
        wave: 'sine',
        volume: 0.065,
        duration: 0.2,
        spacing: 0.08,
      },
      pause: {
        notes: [523.25, 392],
        wave: 'sine',
        volume: 0.04,
        duration: 0.12,
        spacing: 0.07,
      },
      resume: {
        notes: [392, 523.25, 659.25],
        wave: 'sine',
        volume: 0.045,
        duration: 0.13,
        spacing: 0.06,
      },
      menuOpen: {
        notes: [587.33, 783.99],
        wave: 'sine',
        volume: 0.025,
        duration: 0.075,
        spacing: 0.045,
      },
      menuClose: {
        notes: [783.99, 587.33],
        wave: 'sine',
        volume: 0.02,
        duration: 0.07,
        spacing: 0.04,
      },
      shopOpen: {
        notes: [523.25, 659.25, 783.99],
        wave: 'triangle',
        volume: 0.035,
        duration: 0.11,
        spacing: 0.05,
      },
      victory: {
        notes: [523.25, 659.25, 783.99, 1046.5, 1318.5],
        wave: 'sine',
        volume: 0.075,
        duration: 0.23,
        spacing: 0.11,
      },
      trophy: {
        notes: [783.99, 987.77, 1174.66, 1567.98],
        wave: 'sine',
        volume: 0.065,
        duration: 0.2,
        spacing: 0.09,
      },
      recordTrophy: {
        notes: [659.25, 880, 1174.66, 1567.98, 1760],
        wave: 'triangle',
        volume: 0.075,
        duration: 0.22,
        spacing: 0.085,
      },
      purchase: {
        notes: [659.25, 880, 1046.5],
        wave: 'sine',
        volume: 0.05,
        duration: 0.14,
        spacing: 0.06,
      },
      shuffle: {
        notes: [440, 587.33, 783.99, 659.25],
        wave: 'triangle',
        volume: 0.045,
        duration: 0.13,
        spacing: 0.055,
      },
      boosterBomb: {
        notes: [220, 440, 880],
        wave: 'sawtooth',
        volume: 0.045,
        duration: 0.16,
        spacing: 0.055,
      },
      boosterLine: {
        notes: [440, 660, 990],
        wave: 'triangle',
        volume: 0.05,
        duration: 0.15,
        spacing: 0.045,
      },
    }

    const sound = sounds[kind] || sounds.match

    sound.notes.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()

      const start = ctx.currentTime + index * sound.spacing
      const duration = sound.duration

      oscillator.type = sound.wave
      oscillator.frequency.setValueAtTime(frequency, start)

      // Attaque douce, puis extinction progressive.
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(
        Math.min(0.42, sound.volume * 5.2),
        start + Math.min(0.025, duration * 0.2)
      )
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        start + duration
      )

      if (!candyEffectsGainNode ||
          candyEffectsGainNode.context !== ctx) {
        candyEffectsGainNode = ctx.createGain()
        candyEffectsGainNode.gain.value = candyEffectsVolume
        candyEffectsGainNode.connect(getCandyMasterOutput(ctx))
      }

      oscillator.connect(gain)
      gain.connect(candyEffectsGainNode)

      oscillator.start(start)
      oscillator.stop(start + duration + 0.02)
    })
  } catch (error) {
    // Le jeu reste fonctionnel si l'audio n'est pas disponible.
  }
}

function playCandyResolutionSound(result, cascadeIndex = 0) {
  const specials = result?.activatedSpecials || []

  if (specials.some(item => item.type === 'color-bomb')) {
    playCandySound('specialColorBomb')
  } else if (specials.some(item => item.type === 'stripe-h')) {
    playCandySound('specialStripeH')
  } else if (specials.some(item => item.type === 'stripe-v')) {
    playCandySound('specialStripeV')
  } else if (cascadeIndex > 0) {
    playCandySound('cascade')
  } else if (result?.matchSize >= 5) {
    playCandySound('matchFive')
  } else if (result?.matchSize >= 4) {
    playCandySound('matchFour')
  } else {
    playCandySound('match')
  }
}

const NJOKA_TROPHIES = [
  {
    id: "bronze",
    title: "Bronze",
    icon: "🥉",
    target: 5000,
    description: "Cumuler 5 000 points."
  },
  {
    id: "silver",
    title: "Argent",
    icon: "🥈",
    target: 25000,
    description: "Cumuler 25 000 points."
  },
  {
    id: "gold",
    title: "Or",
    icon: "🥇",
    target: 100000,
    description: "Cumuler 100 000 points."
  },
  {
    id: "diamond",
    title: "Diamant",
    icon: "💎",
    target: 500000,
    description: "Cumuler 500 000 points."
  },
  {
    id: "legend",
    title: "Légende",
    icon: "🏆",
    target: 1000000,
    description: "Cumuler 1 000 000 points."
  }
]

function App() {
  const [screen, setScreen] = useState('home')
  const [score, setScore] = useState(0)

  const [lifetimeScore, setLifetimeScore] = useState(() => {
    try {
      return Math.max(
        0,
        Number(localStorage.getItem("njokaCandyLifetimeScore")) || 0
      )
    } catch {
      return 0
    }
  })

  const previousScoreRef = useRef(0)

  const [trophyCelebration, setTrophyCelebration] = useState(null)
  const [recordTrophyCelebration, setRecordTrophyCelebration] = useState(null)
  const recordTrophyQueueRef = useRef([])
  const recordTrophyUnlockedRef = useRef(null)
  if (recordTrophyUnlockedRef.current === null) {
    try {
      const saved = JSON.parse(localStorage.getItem('njokaCandyRecordTrophies') || '[]')
      recordTrophyUnlockedRef.current = new Set(Array.isArray(saved) ? saved : [])
    } catch {
      recordTrophyUnlockedRef.current = new Set()
    }
  }

  const trophySoundPlayedRef = useRef(false)

  useEffect(() => {
    const previousScore = previousScoreRef.current
    const gainedPoints = score - previousScore

    previousScoreRef.current = score

    if (gainedPoints <= 0) return

    setLifetimeScore(current => {
      const updated = current + gainedPoints

      try {
        localStorage.setItem(
          "njokaCandyLifetimeScore",
          String(updated)
        )
      } catch (error) {
        // Le jeu reste jouable même si le stockage est indisponible.
      }

      return updated
    })
  }, [score])

  useEffect(() => {
    let unlockedIds = []

    try {
      unlockedIds = JSON.parse(
        localStorage.getItem("njokaCandyUnlockedTrophies") || "[]"
      )

      if (!Array.isArray(unlockedIds)) {
        unlockedIds = []
      }
    } catch {
      unlockedIds = []
    }

    const newlyUnlocked = NJOKA_TROPHIES.filter(
      trophy =>
        lifetimeScore >= trophy.target &&
        !unlockedIds.includes(trophy.id)
    )

    if (newlyUnlocked.length === 0) return

    const updatedIds = [
      ...unlockedIds,
      ...newlyUnlocked.map(trophy => trophy.id)
    ]

    try {
      localStorage.setItem(
        "njokaCandyUnlockedTrophies",
        JSON.stringify(updatedIds)
      )
    } catch (error) {
      // La progression reste affichée même si le stockage échoue.
    }

    setTrophyCelebration(newlyUnlocked[newlyUnlocked.length - 1])
    trophySoundPlayedRef.current = false
  }, [lifetimeScore])

  useEffect(() => {
    if (!trophyCelebration || trophySoundPlayedRef.current) return

    trophySoundPlayedRef.current = true

    // Le son du trophée respecte désormais le réglage global.
    playCandySound('trophy')
  }, [trophyCelebration])

  const [level, setLevel] = useState(() => {
    try {
      return Math.max(
        1,
        Number(localStorage.getItem('njokaCandyLevel')) || 1
      )
    } catch {
      return 1
    }
  })

  const targetScore = 1000 + (level - 1) * 500
  const pointsRemaining = Math.max(0, targetScore - score)
  const [board, setBoard] = useState(generateBoard)
  const [message, setMessage] = useState('Glisse un bonbon !')
  const [selectedCell, setSelectedCell] = useState(null)
  const [animationTick, setAnimationTick] = useState(0)
  const [burstEffects, setBurstEffects] = useState([])
  const [floatingScore, setFloatingScore] = useState(null)
  const [comboDisplay, setComboDisplay] = useState(null)
  const [comboBonus, setComboBonus] = useState(0)
  const [fallMoves, setFallMoves] = useState({})
  const [isResolving, setIsResolving] = useState(false)

  const [gameStatus, setGameStatus] = useState('playing')
  const [bestScore, setBestScore] = useState(() => {
    try {
      return Number(localStorage.getItem('njokaCandyBestScore')) || 0
    } catch {
      return 0
    }
  })

  const [historicalLeaderboard, setHistoricalLeaderboard] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('njokaCandyHistoricalLeaderboard') || 'null')
      return {
        gamesPlayed: Math.max(0, Number(saved?.gamesPlayed) || 0),
        bestScore: Math.max(0, Number(saved?.bestScore) || 0),
        bestCombo: Math.max(0, Number(saved?.bestCombo) || 0),
        topScores: Array.isArray(saved?.topScores) ? saved.topScores.slice(0, 10) : [],
      }
    } catch {
      return { gamesPlayed: 0, bestScore: 0, bestCombo: 0, topScores: [] }
    }
  })

  const leaderboardRecordedRef = useRef(false)
  const gameFinishedRef = useRef(false)
  const bestComboThisGameRef = useRef(0)

  const [coins, setCoins] = useState(() => {
    try {
      return Math.max(0, Number(localStorage.getItem('njokaCandyCoins')) || 0)
    } catch {
      return 0
    }
  })


  const getDailyMissionDate = () => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  }

  const [dailyMissions, setDailyMissions] = useState(() => {
    const today = getDailyMissionDate()

    try {
      const saved = JSON.parse(
        localStorage.getItem('njokaCandyDailyMissions') || 'null'
      )

      if (saved && saved.date === today) {
        return {
          date: today,
          progress: {
            candies: Math.max(0, Number(saved.progress?.candies) || 0),
            cascades: Math.max(0, Number(saved.progress?.cascades) || 0),
            points: Math.max(0, Number(saved.progress?.points) || 0),
          },
          claimed: Array.isArray(saved.claimed) ? saved.claimed : [],
        }
      }
    } catch {}

    return {
      date: today,
      progress: { candies: 0, cascades: 0, points: 0 },
      claimed: [],
    }
  })


  const [dailyLoginBonus, setDailyLoginBonus] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('njokaCandyDailyLoginBonus') || 'null'
      )

      return {
        lastClaimDate: saved?.lastClaimDate || '',
        streak: Math.max(0, Number(saved?.streak) || 0),
      }
    } catch {
      return { lastClaimDate: '', streak: 0 }
    }
  })

  const [levelRewardStars, setLevelRewardStars] = useState(0)
  const [levelRewardCoins, setLevelRewardCoins] = useState(0)

  const startCell = useRef(null)
  const effectSequence = useRef(0)
  const resolutionLock = useRef(false)
  const resolutionRun = useRef(0)

  const [menuOpen, setMenuOpen] = useState(false)
  const [progressionOpen, setProgressionOpen] = useState(false)
  const [shopOpen, setShopOpen] = useState(false)
  const [rewardsOpen, setRewardsOpen] = useState(false)
  const [audioOpen, setAudioOpen] = useState(false)

  const [activeBooster, setActiveBooster] = useState(null)

  const [boosterInventory, setBoosterInventory] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('njokaCandyBoosters') || '{}'
      )

      return {
        bomb: Math.max(0, Number(saved.bomb) || 0),
        row: Math.max(0, Number(saved.row) || 0),
        shuffle: Math.max(0, Number(saved.shuffle) || 0),
      }
    } catch {
      return { bomb: 0, row: 0, shuffle: 0 }
    }
  })

  const [isPaused, setIsPaused] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return localStorage.getItem('njokaCandySoundEnabled') !== 'false'
    } catch {
      return true
    }
  })
  const [musicEnabled, setMusicEnabled] = useState(() => {
    try {
      return localStorage.getItem('njokaCandyMusicEnabled') === 'true'
    } catch {
      return false
    }
  })

  const [soundVolume, setSoundVolume] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('njokaCandySoundVolume'))
      return Number.isFinite(saved) ? Math.max(0, Math.min(100, saved)) : 80
    } catch {
      return 80
    }
  })

  const [musicVolume, setMusicVolume] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('njokaCandyMusicVolume'))
      return Number.isFinite(saved) ? Math.max(0, Math.min(100, saved)) : 75
    } catch {
      return 75
    }
  })

  const [confirmAction, setConfirmAction] = useState(null)

  const pauseRef = useRef(false)

  useEffect(() => {
    candySoundEnabled = soundEnabled

    try {
      localStorage.setItem(
        'njokaCandySoundEnabled',
        String(soundEnabled)
      )
    } catch {
      // Le jeu reste fonctionnel sans stockage.
    }
  }, [soundEnabled])

  useEffect(() => {
    candyEffectsVolume = (soundVolume / 100) * 1.8

    if (candyEffectsGainNode && candyAudioContext) {
      candyEffectsGainNode.gain.setTargetAtTime(
        candyEffectsVolume,
        candyAudioContext.currentTime,
        0.04
      )
    }

    try {
      localStorage.setItem('njokaCandySoundVolume', String(soundVolume))
    } catch {}
  }, [soundVolume])

  useEffect(() => {
    candyMusicVolume = (musicVolume / 100) * 1.8

    if (candyMusicGainNode && candyAudioContext) {
      candyMusicGainNode.gain.setTargetAtTime(
        candyMusicVolume,
        candyAudioContext.currentTime,
        0.08
      )
    }

    try {
      localStorage.setItem('njokaCandyMusicVolume', String(musicVolume))
    } catch {}
  }, [musicVolume])

  // ===== MUSIQUE D'AMBIANCE NJOKA CANDY : PIANO CÉLESTE FLUIDE =====
  useEffect(() => {
    try {
      localStorage.setItem(
        'njokaCandyMusicEnabled',
        String(musicEnabled)
      )
    } catch {
      // Le jeu reste jouable sans stockage.
    }

    if (!musicEnabled) return

    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext

    if (!AudioContextClass) return

    if (!candyAudioContext) {
      candyAudioContext = new AudioContextClass()
    }

    const ctx = candyAudioContext

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    if (!candyMusicGainNode ||
        candyMusicGainNode.context !== ctx) {
      candyMusicGainNode = ctx.createGain()
      candyMusicGainNode.gain.value = candyMusicVolume
      candyMusicGainNode.connect(getCandyMasterOutput(ctx))
    }

    // Progression harmonique originale.
    // Chaque phrase conserve une cohérence entre basse, accord et mélodie.
    const harmony = [
      {
        bass: 130.81,
        notes: [261.63, 329.63, 392.00],
        melody: [523.25, 392.00, 329.63, 392.00]
      },
      {
        bass: 110.00,
        notes: [220.00, 261.63, 329.63],
        melody: [493.88, 392.00, 329.63, 392.00]
      },
      {
        bass: 87.31,
        notes: [174.61, 220.00, 261.63],
        melody: [440.00, 349.23, 261.63, 349.23]
      },
      {
        bass: 98.00,
        notes: [196.00, 293.66, 392.00],
        melody: [493.88, 392.00, 293.66, 392.00]
      },
      {
        bass: 130.81,
        notes: [261.63, 329.63, 392.00],
        melody: [587.33, 523.25, 392.00, 523.25]
      },
      {
        bass: 110.00,
        notes: [220.00, 261.63, 329.63],
        melody: [523.25, 440.00, 329.63, 440.00]
      },
      {
        bass: 98.00,
        notes: [196.00, 246.94, 293.66],
        melody: [493.88, 392.00, 293.66, 392.00]
      },
      {
        bass: 98.00,
        notes: [196.00, 293.66, 392.00],
        melody: [523.25, 493.88, 392.00, 493.88]
      }
    ]

    const phraseDuration = 3.2
    let harmonyIndex = 0
    let nextPhraseTime = ctx.currentTime + 0.12

    // Enveloppe douce : attaque progressive et extinction sans coupure.
    const playTone = (
      frequency,
      start,
      duration,
      volume,
      wave = 'sine',
      detune = 0
    ) => {
      if (duration <= 0 || volume <= 0) return

      const oscillator = ctx.createOscillator()
      const gain = ctx.createGain()

      oscillator.type = wave
      oscillator.frequency.setValueAtTime(frequency, start)
      oscillator.detune.setValueAtTime(detune, start)

      const attack = Math.min(0.18, duration * 0.22)
      const sustainEnd = Math.max(
        start + attack,
        start + duration * 0.68
      )
      const end = start + duration

      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(
        volume,
        start + attack
      )
      gain.gain.setValueAtTime(volume, sustainEnd)
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        end
      )

      oscillator.connect(gain)
      gain.connect(candyMusicGainNode)

      oscillator.start(start)
      oscillator.stop(end + 0.03)
    }

    const schedulePhrase = (start) => {
      const chord = harmony[harmonyIndex % harmony.length]
      harmonyIndex++

      // Accord feutré : les notes entrent légèrement les unes après les autres.
      chord.notes.forEach((frequency, index) => {
        playTone(
          frequency,
          start + index * 0.075,
          2.85,
          0.105,
          'sine'
        )
      })

      // Mélodie discrète et variée, en quatre notes par phrase.
      chord.melody.forEach((frequency, index) => {
        playTone(
          frequency,
          start + 0.30 + index * 0.72,
          0.68,
          0.060,
          'sine',
          index % 2 === 0 ? 1 : -1
        )
      })

      // Basse ronde, légère, sans envahir les accords.
      playTone(
        chord.bass,
        start,
        2.45,
        0.055,
        'sine'
      )
    }

    // Horloge audio : programmation anticipée, plus régulière
    // qu'un intervalle qui déclenche directement les sons.
    const scheduleMusic = () => {
      if (ctx.state !== 'running') return

      const now = ctx.currentTime

      if (nextPhraseTime < now + 0.04) {
        nextPhraseTime = now + 0.12
      }

      while (nextPhraseTime < now + 0.30) {
        schedulePhrase(nextPhraseTime)
        nextPhraseTime += phraseDuration
      }
    }

    scheduleMusic()

    const musicTimer = window.setInterval(
      scheduleMusic,
      100
    )

    return () => {
      window.clearInterval(musicTimer)
    }
  }, [musicEnabled])



  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score)

      try {
        localStorage.setItem('njokaCandyBestScore', String(score))
      } catch {
        // La partie reste jouable même si le stockage est indisponible.
      }
    }
  }, [score, bestScore])


  const DAILY_MISSION_DEFINITIONS = [
    {
      id: 'candies',
      title: '🍬 Éliminer 100 bonbons',
      target: 100,
      reward: 80,
      unit: 'bonbons',
    },
    {
      id: 'cascades',
      title: '💥 Réaliser 5 cascades',
      target: 5,
      reward: 100,
      unit: 'cascades',
    },
    {
      id: 'points',
      title: '🏆 Accumuler 2 000 points',
      target: 2000,
      reward: 120,
      unit: 'points',
    },
  ]

  function updateDailyMissionProgress(candies, cascades, points) {
    const today = getDailyMissionDate()

    setDailyMissions(previous => {
      const base = previous.date === today
        ? previous
        : {
            date: today,
            progress: { candies: 0, cascades: 0, points: 0 },
            claimed: [],
          }

      const updated = {
        date: today,
        progress: {
          candies: base.progress.candies + Math.max(0, candies || 0),
          cascades: base.progress.cascades + Math.max(0, cascades || 0),
          points: base.progress.points + Math.max(0, points || 0),
        },
        claimed: [...base.claimed],
      }

      try {
        localStorage.setItem(
          'njokaCandyDailyMissions',
          JSON.stringify(updated)
        )
      } catch {}

      return updated
    })
  }

  function claimDailyMission(missionId) {
    const today = getDailyMissionDate()

    const mission = DAILY_MISSION_DEFINITIONS.find(
      item => item.id === missionId
    )

    if (!mission) return

    const current = dailyMissions.date === today
      ? dailyMissions
      : {
          date: today,
          progress: { candies: 0, cascades: 0, points: 0 },
          claimed: [],
        }

    if (current.claimed.includes(missionId)) return

    if (current.progress[missionId] < mission.target) return

    const updated = {
      date: today,
      progress: { ...current.progress },
      claimed: [...current.claimed, missionId],
    }

    setDailyMissions(updated)

    try {
      localStorage.setItem(
        'njokaCandyDailyMissions',
        JSON.stringify(updated)
      )
    } catch {}

    setCoins(previousCoins => {
      const totalCoins = previousCoins + mission.reward

      try {
        localStorage.setItem('njokaCandyCoins', String(totalCoins))
      } catch {}

      return totalCoins
    })

    setMessage(`🎁 Mission accomplie ! +${mission.reward} pièces`)
    playCandySound('missionReward')
  }


  function claimDailyLoginBonus() {
    const today = getDailyMissionDate()

    if (dailyLoginBonus.lastClaimDate === today) {
      setMessage('🎁 Bonus quotidien déjà réclamé aujourd’hui.')
      return
    }

    const yesterdayDate = new Date()
    yesterdayDate.setDate(yesterdayDate.getDate() - 1)

    const yesterday =
      `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`

    const continues =
      dailyLoginBonus.lastClaimDate === yesterday

    const newStreak = continues
      ? dailyLoginBonus.streak + 1
      : 1

    const rewardDay = ((newStreak - 1) % 7) + 1

    const rewards = {
      1: 25,
      2: 50,
      3: 75,
      4: 100,
      5: 150,
      6: 200,
      7: 300,
    }

    const reward = rewards[rewardDay]

    const updated = {
      lastClaimDate: today,
      streak: newStreak,
    }

    setDailyLoginBonus(updated)

    try {
      localStorage.setItem(
        'njokaCandyDailyLoginBonus',
        JSON.stringify(updated)
      )
    } catch {}

    setCoins(previousCoins => {
      const totalCoins = previousCoins + reward

      try {
        localStorage.setItem('njokaCandyCoins', String(totalCoins))
      } catch {}

      return totalCoins
    })

    setMessage(
      `🔥 Série de ${newStreak} jour(s) ! Bonus : +${reward} pièces`
    )

    playCandySound('dailyBonus')
  }

  function newGame() {
    setScreen('game')
    pauseRef.current = false
    setIsPaused(false)
    setMenuOpen(false)
    setConfirmAction(null)
    resolutionRun.current++
    resolutionLock.current = false
    setIsResolving(false)

    setScore(0)
    setBoard(generateBoard())
    setMessage('Glisse un bonbon !')
    setSelectedCell(null)
    setBurstEffects([])
    setFloatingScore(null)
    setFallMoves({})
    setComboDisplay(null)
    setComboBonus(0)
    setLevelRewardStars(0)
    setLevelRewardCoins(0)
    setGameStatus('playing')
    leaderboardRecordedRef.current = false
    gameFinishedRef.current = false
    bestComboThisGameRef.current = 0
    startCell.current = null
  }

  function nextLevel() {
    if (gameStatus !== 'won') return

    setLevel(previousLevel => {
      const next = previousLevel + 1

      try {
        localStorage.setItem('njokaCandyLevel', String(next))
      } catch {
        // Le jeu reste fonctionnel sans stockage.
      }

      return next
    })

    newGame()
  }

  function togglePause() {
    const nextPaused = !pauseRef.current
    pauseRef.current = nextPaused
    setIsPaused(nextPaused)
    setMenuOpen(false)
    setSelectedCell(null)
    startCell.current = null

    setMessage(
      nextPaused ? '⏸️ Partie en pause.' : '▶️ Reprise de la partie !'
    )
    playCandySound(nextPaused ? 'pause' : 'resume')
  }

  function requestConfirmation(action) {
    setConfirmAction(action)
    setMenuOpen(false)
  }

  function cancelConfirmation() {
    setConfirmAction(null)
  }

  function confirmMenuAction() {
    const action = confirmAction
    setConfirmAction(null)

    if (action === 'new-game') {
      newGame()
      return
    }

    if (action === 'home') {
      resolutionRun.current++
      resolutionLock.current = false
      pauseRef.current = false

      setIsPaused(false)
      setIsResolving(false)
      setMenuOpen(false)
      setSelectedCell(null)
      setBurstEffects([])
      setFloatingScore(null)
      setFallMoves({})
      startCell.current = null
      setScreen('home')
    }
  }

  function unlockRecordTrophies(ids) {
    const trophyDefinitions = {
      personal_record: {
        id: 'personal_record',
        icon: '🥇',
        title: 'RECORD PERSONNEL !',
        description: 'Tu viens de battre ton meilleur score historique !',
      },
      top10: {
        id: 'top10',
        icon: '🏆',
        title: 'TOP 10 !',
        description: 'Tu entres parmi les dix meilleurs scores de NJOKA CANDY !',
      },
      combo5: {
        id: 'combo5',
        icon: '🔥',
        title: 'COMBO x5 !',
        description: 'Tu as réalisé une cascade exceptionnelle x5 !',
      },
      combo10: {
        id: 'combo10',
        icon: '💥',
        title: 'COMBO x10 !',
        description: 'Combo légendaire x10 !',
      },
      combo15: {
        id: 'combo15',
        icon: '👑',
        title: 'COMBO x15 !',
        description: 'Incroyable ! Tu as atteint le combo suprême x15 !',
      },
    }

    const unlocked = recordTrophyUnlockedRef.current
    const fresh = ids
      .filter(id => trophyDefinitions[id] && !unlocked.has(id))
      .map(id => trophyDefinitions[id])

    if (fresh.length === 0) return

    fresh.forEach(trophy => unlocked.add(trophy.id))

    try {
      localStorage.setItem(
        'njokaCandyRecordTrophies',
        JSON.stringify([...unlocked])
      )
    } catch {
      // Les records restent utilisables sans persistance.
    }

    recordTrophyQueueRef.current.push(...fresh)

    if (!recordTrophyCelebration) {
      setRecordTrophyCelebration(recordTrophyQueueRef.current.shift() || null)
    }
  }

  useEffect(() => {
    if (!recordTrophyCelebration) return
    playCandySound('recordTrophy')
  }, [recordTrophyCelebration])

  function continueRecordTrophyCelebration() {
    setRecordTrophyCelebration(
      recordTrophyQueueRef.current.shift() || null
    )
  }

  function recordHistoricalGame(finalScore, result) {
    if (leaderboardRecordedRef.current) return
    leaderboardRecordedRef.current = true

    const score = Math.max(0, Number(finalScore) || 0)
    const combo = Math.max(0, bestComboThisGameRef.current || 0)

    const previousBest = historicalLeaderboard.bestScore
    const isPersonalRecord = score > previousBest

    const wouldEnterTop10 =
      historicalLeaderboard.topScores.length < 10 ||
      score > historicalLeaderboard.topScores[historicalLeaderboard.topScores.length - 1].score

    const recordTrophies = []

    if (isPersonalRecord && previousBest > 0) {
      recordTrophies.push('personal_record')
    }

    if (wouldEnterTop10) {
      recordTrophies.push('top10')
    }

    if (combo >= 5) recordTrophies.push('combo5')
    if (combo >= 10) recordTrophies.push('combo10')
    if (combo >= 15) recordTrophies.push('combo15')

    unlockRecordTrophies(recordTrophies)

    const entry = {
      score,
      combo,
      level: Math.max(1, Number(level) || 1),
      result,
      date: new Date().toISOString(),
    }

    setHistoricalLeaderboard(previous => {
      const topScores = [...previous.topScores, entry]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10)

      const updated = {
        gamesPlayed: previous.gamesPlayed + 1,
        bestScore: Math.max(previous.bestScore, score),
        bestCombo: Math.max(previous.bestCombo, combo),
        topScores,
      }

      try {
        localStorage.setItem('njokaCandyHistoricalLeaderboard', JSON.stringify(updated))
      } catch {
        // Le jeu reste fonctionnel sans stockage.
      }

      return updated
    })
  }

  function finishGame(finalScore) {
    if (finalScore < targetScore) return

    // Une victoire ne peut être déclenchée qu'une seule fois.
    if (gameFinishedRef.current) return
    gameFinishedRef.current = true

    recordHistoricalGame(finalScore, 'won')
    playCandySound('victory')
    setGameStatus('won')
    setMessage('🎉 Niveau terminé ! Seuil de points atteint !')

    const scoreRatio = finalScore / targetScore

    const earnedStars =
      scoreRatio >= 1.5 ? 3 :
      scoreRatio >= 1.25 ? 2 : 1

    const earnedCoins = earnedStars * 50

    setLevelRewardStars(earnedStars)
    setLevelRewardCoins(earnedCoins)

    setCoins(previousCoins => {
      const totalCoins = previousCoins + earnedCoins

      try {
        localStorage.setItem('njokaCandyCoins', String(totalCoins))
      } catch {
        // La victoire reste acquise même sans stockage.
      }

      return totalCoins
    })
  }

  function getComboMultiplier(cascadeNumber) {
    if (cascadeNumber >= 8) return 8
    if (cascadeNumber === 7) return 7
    if (cascadeNumber === 6) return 6
    if (cascadeNumber === 5) return 5
    if (cascadeNumber === 4) return 4
    if (cascadeNumber === 3) return 3
    if (cascadeNumber === 2) return 2
    return 1
  }

  function getComboMessage(cascadeNumber) {
    if (cascadeNumber >= 8) return '👑 NJOKA LEGENDARY COMBO !'
    if (cascadeNumber === 7) return '🌈 ULTRA COMBO !'
    if (cascadeNumber === 6) return '⚡ GODLIKE COMBO !'
    if (cascadeNumber === 5) return '🔥 MEGA COMBO !'
    if (cascadeNumber === 4) return '💥 SUPER COMBO !'
    if (cascadeNumber === 3) return '✨ INCROYABLE !'
    if (cascadeNumber === 2) return '🍬 COMBO x2 !'
    return null
  }

  async function executeMove(first, second) {
    if (pauseRef.current) return
    if (gameStatus !== 'playing') return
    if (resolutionLock.current) return
    if (!areNeighbors(first, second)) return

    const swappedBoard = swapCandies(board, first, second)
    const initialMatches = findMatches(swappedBoard)

    const triggeredSpecialIndices = [first, second].filter(
      index => getSpecialType(swappedBoard[index])
    )

    if (
      initialMatches.size === 0 &&
      triggeredSpecialIndices.length === 0
    ) {
      playCandySound('invalid')
      setMessage('Aucune combinaison !')
      setSelectedCell(null)
      return
    }

    resolutionLock.current = true
    setIsResolving(true)
    setSelectedCell(null)
    setFallMoves({})
    setBurstEffects([])

    const runId = ++resolutionRun.current

    let currentBoard = swappedBoard
    let currentScore = score
    let cascadeIndex = 0

    const wait = ms =>
      new Promise(resolve => {
        let remaining = ms
        let lastTime = Date.now()

        const tick = () => {
          if (runId !== resolutionRun.current) {
            resolve()
            return
          }

          const now = Date.now()
          const elapsed = now - lastTime
          lastTime = now

          if (!pauseRef.current) {
            remaining -= elapsed
          }

          if (remaining <= 0) {
            resolve()
            return
          }

          setTimeout(tick, 40)
        }

        tick()
      })

    try {
      // Son de l'échange accepté
      playCandySound('swap')

      // Afficher d'abord l'échange accepté
      setBoard(swappedBoard)
      await wait(120)

      const MAX_CASCADES_PER_MOVE = 100

      while (cascadeIndex < MAX_CASCADES_PER_MOVE) {
        if (runId !== resolutionRun.current) return

        const result = processCascades(
          currentBoard,
          cascadeIndex === 0 ? triggeredSpecialIndices : []
        )

        if (!result) break

        const effectRunId = ++effectSequence.current

        const newBurstEffects = result.matchedCandies.map(
          ({ index, candy }) => ({
            id: `${effectRunId}-${cascadeIndex}-${index}`,
            index,
            candy,
            cascadeIndex,
          })
        )

        setBurstEffects(newBurstEffects)

        setFloatingScore({
          id: effectRunId,
          points: result.points,
          cascades: cascadeIndex + 1,
        })

        const cascadeNumber = cascadeIndex + 1

        bestComboThisGameRef.current = Math.max(
          bestComboThisGameRef.current,
          cascadeNumber
        )
        const comboMultiplier = getComboMultiplier(cascadeNumber)
        const comboMessage = getComboMessage(cascadeNumber)
        const comboExtra = result.points * (comboMultiplier - 1)
        const awardedPoints = result.points + comboExtra

        currentScore += awardedPoints
        setScore(currentScore)

        updateDailyMissionProgress(
          result.matchedCandies.length,
          1,
          awardedPoints
        )
        setComboBonus(comboExtra)
        setComboDisplay(
          comboMessage
            ? {
                message: comboMessage,
                multiplier: comboMultiplier,
                id: effectRunId,
              }
            : null
        )

        if (cascadeIndex === 0) {
          playCandyResolutionSound(result, cascadeIndex)
          setMessage(`Bravo ! +${awardedPoints} points 🍬`)
        } else {
          playCandyResolutionSound(result, cascadeIndex)
          setMessage(
            `🌟 Cascade x${cascadeNumber} ! +${awardedPoints} points`
          )
        }

        // Phase 1 : explosion visible
        await wait(420)

        if (runId !== resolutionRun.current) return

        // Phase 2 : chute et remplissage
        setBurstEffects([])
        setBoard(result.board)
        setFallMoves(result.fallMoves)

        await wait(600)

        if (runId !== resolutionRun.current) return

        setFallMoves({})
        setFloatingScore(null)

        currentBoard = result.board
        cascadeIndex++
      }

      if (runId !== resolutionRun.current) return

      // Finaliser la résolution complète du mouvement
      setBoard(currentBoard)
      setFallMoves({})
      setBurstEffects([])
      setFloatingScore(null)

      if (cascadeIndex > 1) {
        setMessage(
          `✨ ${cascadeIndex} cascades ! +${currentScore - score} points`
        )
      } else if (cascadeIndex === 1) {
        setMessage(`Bravo ! +${currentScore - score} points 🍬`)
      }

      if (cascadeIndex >= MAX_CASCADES_PER_MOVE) {
        setMessage(
          `⚠️ Limite de ${MAX_CASCADES_PER_MOVE} cascades atteinte. Le plateau est stabilisé.`
        )
      }

      setComboDisplay(null)
      setComboBonus(0)
      finishGame(currentScore)

      // Mélanger si aucun mouvement valide n'existe
      if (
        currentScore < targetScore &&
        !hasValidMove(currentBoard)
      ) {
        const shuffleResult = shuffleBoard(currentBoard)

        setBoard(shuffleResult.board)
        setMessage(
          shuffleResult.success
            ? 'Plateau mélangé ! Continue à jouer.'
            : '⚠️ Impossible de réorganiser ce plateau sans perdre de bonbons.'
        )
      }
    } finally {
      if (runId === resolutionRun.current) {
        resolutionLock.current = false
        setIsResolving(false)
      }
    }
  }

  const boosterPrices = {
    bomb: 150,
    row: 100,
    shuffle: 75,
  }

  function purchaseBooster(type) {
    if (
      gameStatus !== 'playing' ||
      pauseRef.current ||
      isPaused ||
      resolutionLock.current ||
      isResolving
    ) {
      setMessage('⛔ Achat indisponible pendant cette action.')
      return
    }

    const price = boosterPrices[type]

    if (!price) return

    if (coins < price) {
      setMessage('💰 Pas assez de pièces pour cet achat !')
      playCandySound('invalid')
      return
    }

    setCoins(previous => {
      const total = previous - price

      try {
        localStorage.setItem('njokaCandyCoins', String(total))
      } catch {}

      return total
    })

    setBoosterInventory(previous => {
      const updated = {
        ...previous,
        [type]: previous[type] + 1,
      }

      try {
        localStorage.setItem(
          'njokaCandyBoosters',
          JSON.stringify(updated)
        )
      } catch {}

      return updated
    })

    playCandySound('purchase')
    setMessage('🛒 Booster acheté avec succès !')
  }

  function activateBooster(type) {
    if (gameStatus !== 'playing') return
    if (isPaused || resolutionLock.current || isResolving) return

    if (!boosterInventory[type]) {
      setMessage('🛒 Tu ne possèdes pas ce booster.')
      return
    }

    if (type === 'shuffle') {
      const shuffleResult = shuffleBoard(board)

      if (!shuffleResult.success) {
        setMessage(
          '⚠️ Mélange impossible avec cette distribution. Ton booster est conservé.'
        )
        return
      }

      setBoard(shuffleResult.board)
      setBoosterInventory(previous => {
        const updated = {
          ...previous,
          shuffle: Math.max(0, previous.shuffle - 1),
        }

        try {
          localStorage.setItem(
            'njokaCandyBoosters',
            JSON.stringify(updated)
          )
        } catch {}

        return updated
      })

      setActiveBooster(null)
      setShopOpen(false)
      setMenuOpen(false)
      setSelectedCell(null)
      setMessage('🔀 Plateau mélangé grâce au booster !')
      playCandySound('shuffle')
      return
    }

    setActiveBooster(type)
    setShopOpen(false)
    setMenuOpen(false)
    setSelectedCell(null)

    setMessage(
      type === 'bomb'
        ? '💥 Bombe de zone activée : touche une case !'
        : '➖ Bombe de rangée activée : touche une case !'
    )
  }

  async function useBoosterOnCell(index) {
    if (!activeBooster) return false

    const type = activeBooster

    // Protection contre l'utilisation en pause ou après la partie.
    if (
      gameStatus !== 'playing' ||
      pauseRef.current ||
      isPaused
    ) {
      setActiveBooster(null)
      setMessage('⛔ Booster indisponible : reprends une partie active.')
      return true
    }

    if (!boosterInventory[type]) {
      setActiveBooster(null)
      setMessage("Aucun booster disponible.")
      return true
    }

    if (resolutionLock.current || isResolving) return true

    const targets = new Set()

    if (type === "row") {
      const row = Math.floor(index / SIZE)

      for (let col = 0; col < SIZE; col++) {
        targets.add(row * SIZE + col)
      }
    } else if (type === "bomb") {
      const row = Math.floor(index / SIZE)
      const col = index % SIZE

      for (
        let r = Math.max(0, row - 1);
        r <= Math.min(SIZE - 1, row + 1);
        r++
      ) {
        for (
          let c = Math.max(0, col - 1);
          c <= Math.min(SIZE - 1, col + 1);
          c++
        ) {
          targets.add(r * SIZE + c)
        }
      }
    } else {
      setActiveBooster(null)
      return true
    }

    resolutionLock.current = true
    setIsResolving(true)
    setSelectedCell(null)
    setFallMoves({})
    setBurstEffects([])
    setFloatingScore(null)

    const runId = ++resolutionRun.current

    let currentBoard = [...board]
    let currentScore = score
    let cascadeIndex = 0

    const wait = ms =>
      new Promise(resolve => {
        let remaining = ms
        let lastTime = Date.now()

        const tick = () => {
          if (runId !== resolutionRun.current) {
            resolve()
            return
          }

          const now = Date.now()
          const elapsed = now - lastTime
          lastTime = now

          if (!pauseRef.current) {
            remaining -= elapsed
          }

          if (remaining <= 0) {
            resolve()
            return
          }

          setTimeout(tick, 40)
        }

        tick()
      })

    // Consommer le booster et sauvegarder l'inventaire.
    setBoosterInventory(previous => {
      const updated = {
        ...previous,
        [type]: Math.max(0, previous[type] - 1),
      }

      try {
        localStorage.setItem(
          "njokaCandyBoosters",
          JSON.stringify(updated)
        )
      } catch {}

      return updated
    })

    setActiveBooster(null)

    try {
      setMessage(
        type === "bomb"
          ? "💣 Explosion de la bombe !"
          : "⚡ Destruction de la ligne !"
      )

      playCandySound(type === "bomb" ? "boosterBomb" : "boosterLine")

      // La première résolution force les cases du booster.
      const MAX_CASCADES_PER_MOVE = 100

      while (cascadeIndex < MAX_CASCADES_PER_MOVE) {
        if (runId !== resolutionRun.current) return true

        const result = processCascades(
          currentBoard,
          cascadeIndex === 0 ? [...targets] : []
        )

        if (!result) break

        const effectRunId = ++effectSequence.current

        if (
          cascadeIndex > 0 ||
          (result.activatedSpecials || []).length > 0
        ) {
          playCandyResolutionSound(result, cascadeIndex)
        }

        const newBurstEffects = result.matchedCandies.map(
          ({ index, candy }) => ({
            id: `${effectRunId}-booster-${cascadeIndex}-${index}`,
            index,
            candy,
            cascadeIndex,
          })
        )

        setBurstEffects(newBurstEffects)

        const cascadeNumber = cascadeIndex + 1
        const comboMultiplier = getComboMultiplier(cascadeNumber)
        const comboMessage = getComboMessage(cascadeNumber)
        const comboExtra = result.points * (comboMultiplier - 1)
        const awardedPoints = result.points + comboExtra

        currentScore += awardedPoints
        setScore(currentScore)

        updateDailyMissionProgress(
          result.matchedCandies.length,
          1,
          awardedPoints
        )
        setComboBonus(comboExtra)

        setFloatingScore({
          id: effectRunId,
          points: awardedPoints,
          cascades: cascadeNumber,
        })

        setComboDisplay(
          comboMessage
            ? {
                message: comboMessage,
                multiplier: comboMultiplier,
                id: effectRunId,
              }
            : null
        )

        setMessage(
          cascadeIndex === 0
            ? `💥 Booster : +${awardedPoints} points !`
            : `🌟 Cascade x${cascadeNumber} : +${awardedPoints} points !`
        )

        // Phase explosion
        await wait(420)

        if (runId !== resolutionRun.current) return true

        // Phase chute et remplissage
        setBurstEffects([])
        setBoard(result.board)
        setFallMoves(result.fallMoves)

        await wait(600)

        if (runId !== resolutionRun.current) return true

        setFallMoves({})
        setFloatingScore(null)

        currentBoard = result.board
        cascadeIndex++
      }

      if (runId !== resolutionRun.current) return true

      setBoard(currentBoard)
      setFallMoves({})
      setBurstEffects([])
      setFloatingScore(null)
      setComboDisplay(null)
      setComboBonus(0)

      if (cascadeIndex >= MAX_CASCADES_PER_MOVE) {
        setMessage(
          `⚠️ Limite de ${MAX_CASCADES_PER_MOVE} cascades atteinte.`
        )
      } else if (cascadeIndex > 1) {
        setMessage(
          `✨ ${cascadeIndex} cascades déclenchées par le booster !`
        )
      } else {
        setMessage(`💥 Booster réussi : +${currentScore - score} points !`)
      }

      finishGame(currentScore)

      // Mélanger si le plateau est devenu injouable.
      if (
        currentScore < targetScore &&
        !hasValidMove(currentBoard)
      ) {
        const shuffleResult = shuffleBoard(currentBoard)

        setBoard(shuffleResult.board)
        setMessage(
          shuffleResult.success
            ? '🔀 Plateau mélangé ! Continue à jouer.'
            : '⚠️ Impossible de réorganiser ce plateau sans perdre de bonbons.'
        )
      }

      return true
    } finally {
      if (runId === resolutionRun.current) {
        resolutionLock.current = false
        setIsResolving(false)
      }
    }
  }

  function handleCellTap(index) {
    if (pauseRef.current) return
    if (gameStatus !== 'playing') return
    if (resolutionLock.current || isResolving) return

    if (activeBooster) {
      useBoosterOnCell(index)
      return
    }

    if (selectedCell === null) {
      setSelectedCell(index)
      playCandySound('select')
      setMessage('Choisis un bonbon voisin.')
      return
    }

    if (selectedCell === index) {
      setSelectedCell(null)
      setMessage('Sélection annulée.')
      return
    }

    if (areNeighbors(selectedCell, index)) {
      executeMove(selectedCell, index)
      return
    }

    // Nouvelle sélection si les cases ne sont pas voisines
    setSelectedCell(index)
    playCandySound('select')
    setMessage('Choisis un bonbon voisin.')
  }

  function handlePointerDown(event) {
    if (pauseRef.current) return
    if (gameStatus !== 'playing') return
    if (resolutionLock.current || isResolving) return

    const cell = event.target.closest('.candy-cell')
    if (!cell) return

    startCell.current = Number(cell.dataset.index)
  }

  function handlePointerUp(event) {
    if (pauseRef.current) {
      startCell.current = null
      return
    }

    if (resolutionLock.current || isResolving) {
      startCell.current = null
      return
    }
    if (startCell.current === null) return

    const first = startCell.current
    startCell.current = null

    // Sans capture du pointeur, le navigateur peut identifier
    // normalement la case située sous le doigt.
    const element = document.elementFromPoint(
      event.clientX,
      event.clientY
    )

    const cell = element?.closest('.candy-cell')
    if (!cell) return

    const second = Number(cell.dataset.index)

    // Glissement direct sur une case voisine.
    if (first !== second && areNeighbors(first, second)) {
      executeMove(first, second)
      return
    }

    // Interaction par sélection successive.
    handleCellTap(second)
  }

  function handlePointerCancel() {
    startCell.current = null
  }

  return (
    <>
      {screen === 'home' && (
        <div className="home-screen">
          <div className="home-orb orb-one">🍬</div>
          <div className="home-orb orb-two">🍭</div>
          <div className="home-orb orb-three">🍫</div>

          <header className="home-header">
            <div className="home-logo">
              <img src={`${import.meta.env.BASE_URL}logoo.png`} alt="Logo NJOKA CANDY" />
            </div>
            <h1>NJOKA <span>CANDY</span></h1>
            <p className="home-subtitle">LE ROYAUME DES BONBONS</p>
          </header>

          <section className="home-card">
            <div className="home-card-glow"></div>
            <div className="home-badge">✨ JEU DE PUZZLE ✨</div>

            <h2>Prêt à t'amuser ?</h2>
            <div className="home-badge">
              🏆 NIVEAU {level}
            </div>
            <p className="home-description">
              Aligne les bonbons, déclenche des cascades
              et relève le défi !
            </p>

            <div className="home-record">
              <span>🏆 TON RECORD</span>
              <strong>{bestScore}</strong>
              <small>points</small>
            </div>

            <button className="play-button" onClick={newGame}>
              <span>▶</span> JOUER
            </button>

            <div className="home-goal">
              <div>
                <span>🎯 OBJECTIF</span>
                <strong>{targetScore.toLocaleString('fr-FR')} points</strong>
              </div>
              <div>
                <span>♾️ COUPS</span>
                <strong>Illimités</strong>
              </div>
            </div>
          </section>

          <section className="home-rules">
            <h3>🍬 COMMENT JOUER ?</h3>
            <div className="rule-item">
              <span className="rule-icon">👆</span>
              <p>Échange deux bonbons voisins.</p>
            </div>
            <div className="rule-item">
              <span className="rule-icon">🍭</span>
              <p>Aligne au moins 3 bonbons identiques.</p>
            </div>
            <div className="rule-item">
              <span className="rule-icon">💥</span>
              <p>Déclenche des cascades pour gagner des points.</p>
            </div>
          </section>

          <footer className="home-footer">
            © Mbida Mbida Camille — Tous droits réservés.
          </footer>
        </div>
      )}

      {recordTrophyCelebration && (
        <div className="njoka-record-trophy-overlay">
          <div className="njoka-record-trophy-card">
            <div className="njoka-record-trophy-sparkles">✨ 🎉 ✨</div>
            <div className="njoka-record-trophy-icon">
              {recordTrophyCelebration.icon}
            </div>
            <h2>{recordTrophyCelebration.title}</h2>
            <p>{recordTrophyCelebration.description}</p>
            <button
              className="menu-action"
              onClick={continueRecordTrophyCelebration}
            >
              Continuer 🍬
            </button>
          </div>
        </div>
      )}

      {trophyCelebration && (
        <div className="njoka-trophy-celebration-overlay">
          <div className="njoka-trophy-celebration">
            <div className="njoka-trophy-confetti">✨ 🎉 ✨</div>

            <div className="njoka-trophy-celebration-icon">
              {trophyCelebration.icon}
            </div>

            <h2>🏆 TROPHÉE DÉBLOQUÉ !</h2>

            <h3>{trophyCelebration.title}</h3>

            <p>{trophyCelebration.description}</p>

            <div className="njoka-trophy-celebration-stars">
              ⭐ ⭐ ⭐
            </div>

            <button
              className="menu-action"
              onClick={() => setTrophyCelebration(null)}
            >
              Continuer à jouer 🍬
            </button>
          </div>
        </div>
      )}

      {screen === 'game' && (
        <div className="game-container">

      <div className="game-menu-wrapper">
        <button
          type="button"
          className="game-menu-toggle"
          onClick={() => {
            const next = !menuOpen
            setMenuOpen(next)
            setShopOpen(false)
            playCandySound(next ? 'menuOpen' : 'menuClose')
          }}
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          aria-expanded={menuOpen}
          aria-controls="njoka-candy-game-menu"
        >
          {menuOpen ? '✕' : '☰'}
        </button>

        {menuOpen && (
          <div
            id="njoka-candy-game-menu"
            className="game-menu-panel"
            role="region"
            aria-label="Commandes et récompenses NJOKA CANDY"
          >
            <button
              className="menu-action shop-toggle"
              onClick={() => {
                const next = !shopOpen
        setShopOpen(next)
        if (next) {
          setProgressionOpen(false)
          setRewardsOpen(false)
          setAudioOpen(false)
        }
                playCandySound(next ? 'shopOpen' : 'menuClose')
              }}
            >
              {shopOpen ? '✖️ Fermer la boutique' : '🛒 Boutique'}
            </button>

            {shopOpen && (
              <div className="booster-shop">
                <h3>🍬 BOUTIQUE NJOKA</h3>
                <p className="shop-coins">
                  💰 {coins.toLocaleString('fr-FR')} pièces
                </p>

                <div className="booster-item">
                  <strong>💥 Bombe de zone</strong>
                  <span>Élimine 3 × 3 bonbons.</span>
                  <span>Stock : {boosterInventory.bomb}</span>
                  <button
                    className="menu-action"
                    onClick={() => purchaseBooster('bomb')}
                  >
                    Acheter — 150 🪙
                  </button>
                  <button
                    className="menu-action booster-use"
                    disabled={boosterInventory.bomb <= 0}
                    onClick={() => activateBooster('bomb')}
                  >
                    Utiliser
                  </button>
                </div>

                <div className="booster-item">
                  <strong>➖ Bombe de rangée</strong>
                  <span>Élimine une rangée complète.</span>
                  <span>Stock : {boosterInventory.row}</span>
                  <button
                    className="menu-action"
                    onClick={() => purchaseBooster('row')}
                  >
                    Acheter — 100 🪙
                  </button>
                  <button
                    className="menu-action booster-use"
                    disabled={boosterInventory.row <= 0}
                    onClick={() => activateBooster('row')}
                  >
                    Utiliser
                  </button>
                </div>

                <div className="booster-item">
                  <strong>🔀 Mélange magique</strong>
                  <span>Réorganise le plateau.</span>
                  <span>Stock : {boosterInventory.shuffle}</span>
                  <button
                    className="menu-action"
                    onClick={() => purchaseBooster('shuffle')}
                  >
                    Acheter — 75 🪙
                  </button>
                  <button
                    className="menu-action booster-use"
                    disabled={boosterInventory.shuffle <= 0}
                    onClick={() => activateBooster('shuffle')}
                  >
                    Utiliser
                  </button>
                </div>
              </div>
            )}





            <button
              type="button"
              className="menu-action progression-toggle"
              aria-expanded={progressionOpen}
              onClick={() => setProgressionOpen(open => {
          const next = !open
          if (next) {
            setShopOpen(false)
            setRewardsOpen(false)
            setAudioOpen(false)
          }
          return next
        })}
            >
              {progressionOpen
                ? "✖️ Fermer Progression"
                : "🗺️ Progression & statistiques"}
            </button>

            {progressionOpen && (
              <section
                className="njoka-progression-panel"
                aria-label="Progression et statistiques"
              >
                <h3>🗺️ CARTE DES NIVEAUX</h3>

                <div className="njoka-progression-summary">
                  <div>
                    <span>📍 Niveau actuel</span>
                    <strong>{level}</strong>
                  </div>
                  <div>
                    <span>🎯 Objectif</span>
                    <strong>{targetScore.toLocaleString("fr-FR")} pts</strong>
                  </div>
                </div>

                <div className="njoka-level-map">
                  {Array.from(
                    { length: 10 },
                    (_, index) => Math.max(1, level - 3) + index
                  ).map(mapLevel => {
                    const completed = mapLevel < level
                    const current = mapLevel === level
                    const locked = mapLevel > level

                    return (
                      <div
                        key={mapLevel}
                        className={
                          "njoka-level-map-item " +
                          (completed
                            ? "completed"
                            : current
                              ? "current"
                              : "locked")
                        }
                        aria-label={
                          completed
                            ? `Niveau ${mapLevel} terminé`
                            : current
                              ? `Niveau ${mapLevel} actuel`
                              : `Niveau ${mapLevel} verrouillé`
                        }
                      >
                        <span>
                          {completed ? "✓" : locked ? "🔒" : "⭐"}
                        </span>
                        <strong>{mapLevel}</strong>
                        <small>
                          {completed
                            ? "Terminé"
                            : current
                              ? "En cours"
                              : "Verrouillé"}
                        </small>
                      </div>
                    )
                  })}
                </div>

                <h3>📊 STATISTIQUES GLOBALES</h3>

                <div className="njoka-progression-stats">
                  <div>
                    <span>🎮 Parties terminées</span>
                    <strong>
                      {historicalLeaderboard.gamesPlayed.toLocaleString("fr-FR")}
                    </strong>
                  </div>

                  <div>
                    <span>🏆 Meilleur score</span>
                    <strong>
                      {historicalLeaderboard.bestScore.toLocaleString("fr-FR")}
                    </strong>
                  </div>

                  <div>
                    <span>🔥 Meilleur combo</span>
                    <strong>x{historicalLeaderboard.bestCombo}</strong>
                  </div>

                  <div>
                    <span>⭐ Points cumulés</span>
                    <strong>{lifetimeScore.toLocaleString("fr-FR")}</strong>
                  </div>

                  <div>
                    <span>💰 Pièces disponibles</span>
                    <strong>{coins.toLocaleString("fr-FR")}</strong>
                  </div>
                </div>

                <p className="njoka-progression-note">
                  Les niveaux précédents sont considérés comme terminés.
                  Le niveau actuel est actif. Les niveaux suivants seront
                  débloqués après une victoire.
                </p>
              </section>
            )}

<button
              className="menu-action menu-section-toggle"
              type="button"
              aria-expanded={rewardsOpen}
              onClick={() => {
                const next = !rewardsOpen
                setRewardsOpen(next)
                if (next) {
                  setShopOpen(false)
                  setProgressionOpen(false)
                  setAudioOpen(false)
                }
                playCandySound(next ? 'menuOpen' : 'menuClose')
              }}
            >
              {rewardsOpen ? '▼' : '▶'} 🏆 Récompenses & palmarès
            </button>

            {rewardsOpen && (
<>
<section className="njoka-trophies-panel">
              <h3>🏆 TROPHÉES NJOKA</h3>

              <div className="njoka-trophy-total">
                <span>⭐ Points cumulés</span>
                <strong>{lifetimeScore.toLocaleString("fr-FR")}</strong>
              </div>

              {NJOKA_TROPHIES.map(trophy => {
                const unlocked = lifetimeScore >= trophy.target
                const progress = Math.min(
                  100,
                  (lifetimeScore / trophy.target) * 100
                )

                return (
                  <div
                    className={
                      "njoka-trophy-item " +
                      (unlocked ? "unlocked" : "locked")
                    }
                    key={trophy.id}
                  >
                    <div className="njoka-trophy-heading">
                      <span className="njoka-trophy-icon">
                        {trophy.icon}
                      </span>

                      <div className="njoka-trophy-info">
                        <strong>{trophy.title}</strong>
                        <small>{trophy.description}</small>
                      </div>

                      <span className="njoka-trophy-status">
                        {unlocked ? "✅" : "🔒"}
                      </span>
                    </div>

                    <div className="njoka-trophy-progress">
                      <div
                        className="njoka-trophy-progress-fill"
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    <div className="njoka-trophy-progress-label">
                      {lifetimeScore.toLocaleString("fr-FR")}
                      {" / "}
                      {trophy.target.toLocaleString("fr-FR")}
                      {" points"}
                    </div>
                  </div>
                )
              })}
            </section>

<section className="njoka-historical-leaderboard">
              <h3>🏆 PALMARÈS HISTORIQUE</h3>

              <div className="njoka-leaderboard-stats">
                <div className="njoka-leaderboard-stat">
                  <span>🎮 Parties terminées</span>
                  <strong>{historicalLeaderboard.gamesPlayed.toLocaleString("fr-FR")}</strong>
                </div>
                <div className="njoka-leaderboard-stat">
                  <span>⭐ Meilleur score</span>
                  <strong>{historicalLeaderboard.bestScore.toLocaleString("fr-FR")}</strong>
                </div>
                <div className="njoka-leaderboard-stat">
                  <span>🔥 Meilleur combo</span>
                  <strong>x{historicalLeaderboard.bestCombo}</strong>
                </div>
              </div>

              <h4>🥇 TOP 10 DES SCORES</h4>

              {historicalLeaderboard.topScores.length === 0 ? (
                <p className="njoka-leaderboard-empty">
                  Termine une partie pour entrer dans le classement.
                </p>
              ) : (
                <ol className="njoka-leaderboard-list">
                  {historicalLeaderboard.topScores.map((entry, index) => (
                    <li key={`${entry.date}-${index}`}>
                      <span className="njoka-leaderboard-rank">
                        {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`}
                      </span>
                      <span className="njoka-leaderboard-score">
                        {Number(entry.score).toLocaleString("fr-FR")} pts
                      </span>
                      <span className="njoka-leaderboard-details">
                        Niveau {entry.level} · Combo x{entry.combo}
                      </span>
                      <span>{entry.result === "won" ? "🏆" : "💔"}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

<section className="daily-login-panel">
              <h3>🔥 BONUS DE CONNEXION</h3>

              <div className="daily-login-streak">
                <span>📅 Série actuelle</span>
                <strong>
                  {dailyLoginBonus.streak} jour(s)
                </strong>
              </div>

              <div className="daily-login-rewards">
                <span>Jour 1 : 25 💰</span>
                <span>Jour 2 : 50 💰</span>
                <span>Jour 3 : 75 💰</span>
                <span>Jour 4 : 100 💰</span>
                <span>Jour 5 : 150 💰</span>
                <span>Jour 6 : 200 💰</span>
                <span>Jour 7 : 300 💰</span>
              </div>

              <button
                className="menu-action daily-login-claim"
                disabled={
                  dailyLoginBonus.lastClaimDate === getDailyMissionDate()
                }
                onClick={claimDailyLoginBonus}
              >
                {dailyLoginBonus.lastClaimDate === getDailyMissionDate()
                  ? '✅ Bonus du jour réclamé'
                  : '🎁 Réclamer mon bonus'}
              </button>

              <p className="daily-login-note">
                Connecte-toi chaque jour pour augmenter ta série.
                Une journée manquée remet la série à zéro.
              </p>
            </section>

            <section className="daily-missions-panel">
              <h3>📅 MISSIONS DU JOUR</h3>

              <p className="shop-coins">
                💰 Solde : {coins.toLocaleString('fr-FR')} pièces
              </p>

              {DAILY_MISSION_DEFINITIONS.map(mission => {
                const today = getDailyMissionDate()

                const progress = dailyMissions.date === today
                  ? dailyMissions.progress[mission.id]
                  : 0

                const claimed = dailyMissions.date === today
                  && dailyMissions.claimed.includes(mission.id)

                const completed = progress >= mission.target

                return (
                  <div className="daily-mission-item" key={mission.id}>
                    <strong>{mission.title}</strong>

                    <div className="daily-mission-progress">
                      {Math.min(progress, mission.target).toLocaleString('fr-FR')}
                      {' / '}
                      {mission.target.toLocaleString('fr-FR')}
                      {' '}
                      {mission.unit}
                    </div>

                    <div
                      className="daily-mission-bar"
                      role="progressbar"
                      aria-valuenow={Math.min(progress, mission.target)}
                      aria-valuemin={0}
                      aria-valuemax={mission.target}
                    >
                      <div
                        className="daily-mission-bar-fill"
                        style={{
                          width: `${Math.min(100, (progress / mission.target) * 100)}%`,
                        }}
                      />
                    </div>

                    <button
                      className="menu-action daily-mission-claim"
                      disabled={!completed || claimed}
                      onClick={() => claimDailyMission(mission.id)}
                    >
                      {claimed
                        ? '✅ Récompense réclamée'
                        : completed
                          ? `🎁 Réclamer ${mission.reward} pièces`
                          : `🔒 Récompense : ${mission.reward} pièces`}
                    </button>
                  </div>
                )
              })}
            </section>

                        </>
                        )}

            <button
              className="menu-action"
              onClick={togglePause}
              disabled={gameStatus !== 'playing'}
            >
              {isPaused ? '▶️ Reprendre' : '⏸️ Pause'}
            </button>

            <button
              className="menu-action menu-section-toggle"
              type="button"
              aria-expanded={audioOpen}
              onClick={() => {
                const next = !audioOpen
                setAudioOpen(next)
                if (next) {
                  setShopOpen(false)
                  setProgressionOpen(false)
                  setRewardsOpen(false)
                }
                playCandySound(next ? 'menuOpen' : 'menuClose')
              }}
            >
              {audioOpen ? '▼' : '▶'} 🎵 Son & musique
            </button>

            {audioOpen && (
<>
<button
              className="menu-action"
              onClick={() => setSoundEnabled(enabled => !enabled)}
            >
              {soundEnabled ? '🔊 Son activé' : '🔇 Son désactivé'}
            </button>

            <section className="njoka-audio-settings">
              <h3>🎚️ RÉGLAGES AUDIO</h3>

              <label className="njoka-volume-control">
                <span>
                  🎵 Volume de la musique
                  <strong>{musicVolume}%</strong>
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={musicVolume}
                  onChange={(event) =>
                    setMusicVolume(Number(event.target.value))
                  }
                  aria-label="Volume de la musique"
                />
              </label>

              <label className="njoka-volume-control">
                <span>
                  🔊 Volume des effets sonores
                  <strong>{soundVolume}%</strong>
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={soundVolume}
                  onChange={(event) =>
                    setSoundVolume(Number(event.target.value))
                  }
                  aria-label="Volume des effets sonores"
                />
              </label>
            </section>

                        </>
                        )}

            <button
              className="menu-action"
              onClick={() => requestConfirmation('home')}
            >
              🏠 Retour à l’accueil
            </button>

            <button
              className="menu-action menu-action-danger"
              onClick={() => requestConfirmation('new-game')}
            >
              🔄 Nouvelle partie
            </button>
          </div>
        )}
      </div>

      <header className="game-header">
        <h1>🍭 NJOKA CANDY</h1>
        <p>Le royaume des bonbons</p>
      </header>

      <section className="game-info">
        <div className="info-box">
          <span>🏆 NIVEAU</span>
          <strong>{level}</strong>
        </div>

        <div className="info-box">
          <span>🎯 OBJECTIF</span>
          <strong>{targetScore.toLocaleString('fr-FR')}</strong>
        </div>
        <div className="info-box">
          <span>⭐ SCORE</span>
          <strong>{score}</strong>
        </div>

        <div className="info-box">
          <span>📈 POINTS RESTANTS</span>
          <strong>{pointsRemaining.toLocaleString('fr-FR')}</strong>
        </div>

        <div className="info-box">
          <span>🏆 RECORD</span>
          <strong>{bestScore}</strong>
        </div>
      </section>

      <div className="game-message">
        {isResolving ? '🍬 Les cascades se déroulent...' : message}
      </div>

      <button
        className="njoka-candy-music-toggle"
        type="button"
        onClick={async () => {
          // Désactivation immédiate, sans interrompre inutilement
          // la gestion du contexte audio.
          if (musicEnabled) {
            setMusicEnabled(false)
            return
          }

          try {
            // Création du contexte audio lors du clic utilisateur.
            if (!candyAudioContext) {
              const AudioContextClass =
                window.AudioContext || window.webkitAudioContext

              if (AudioContextClass) {
                candyAudioContext = new AudioContextClass()
              }
            }

            if (!candyAudioContext) {
              console.warn('NJOKA CANDY : AudioContext indisponible.')
              return
            }

            // Reprise effective avant l'activation de la musique.
            if (candyAudioContext.state === 'suspended') {
              await candyAudioContext.resume()
            }

            if (candyAudioContext.state === 'running') {
              setMusicEnabled(true)
            } else {
              console.warn(
                'NJOKA CANDY : le contexte audio ne démarre pas.',
                candyAudioContext.state
              )
            }
          } catch (error) {
            console.error(
              'NJOKA CANDY : échec de l’activation musicale.',
              error
            )
          }
        }}
        aria-label={musicEnabled ? 'Désactiver la musique' : 'Activer la musique'}
      >
        {musicEnabled ? '🎵 Musique ON' : '🎵 Musique OFF'}
      </button>

      <main
        className="game-board"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        {comboDisplay && (
          <div
            className={`combo-display-overlay combo-level-${comboDisplay.multiplier}`}
            key={comboDisplay.id}
          >
            <span className="combo-message">{comboDisplay.message}</span>
            <span className="combo-multiplier">
              x{comboDisplay.multiplier}
            </span>
            {comboBonus > 0 && (
              <span className="combo-bonus">
                +{comboBonus.toLocaleString('fr-FR')} POINTS BONUS
              </span>
            )}
          </div>
        )}

        {board.map((candy, index) => {
          const specialType = getSpecialType(candy)
          const candyEmoji = getCandyColor(candy)

          const isHorizontalStripe = specialType === 'stripe-h'
          const isVerticalStripe = specialType === 'stripe-v'
          const isStriped = isHorizontalStripe || isVerticalStripe
          const isBomb = specialType === 'color-bomb'

          return (
            <div
              className={`candy-cell ${
                isStriped ? 'special-candy-striped' : ''
              } ${
                isHorizontalStripe ? 'special-candy-stripe-h' : ''
              } ${
                isVerticalStripe ? 'special-candy-stripe-v' : ''
              } ${
                isBomb ? 'special-candy-bomb' : ''
              } ${
                fallMoves[index] ? 'candy-fall' : ''
              } ${
                selectedCell === index ? 'selected' : ''
              } ${animationTick % 2 === 0 ? 'candy-anim-a' : 'candy-anim-b'}`}
              style={fallMoves[index] ? {
                '--fall-offset': `${fallMoves[index].offset * 100}%`,
                '--fall-duration': `${fallMoves[index].duration}s`,
              } : undefined}
              data-index={index}
              key={index}
            >
              {candyEmoji}
              {isHorizontalStripe && (
                <span className="special-candy-indicator" aria-label="Rayures horizontales">↔</span>
              )}
              {isVerticalStripe && (
                <span className="special-candy-indicator" aria-label="Rayures verticales">↕</span>
              )}
              {isBomb && (
                <span className="special-candy-indicator">🌈</span>
              )}
            </div>
          )
        })}

        <div className="candy-fx-layer">
          {burstEffects.map(effect => (
            <div
              key={effect.id}
              className={`candy-burst cascade-${Math.min(effect.cascadeIndex, 3)}`}
              style={{
                left: `${((effect.index % 8) + 0.5) * 12.5}%`,
                top: `${(Math.floor(effect.index / 8) + 0.5) * 12.5}%`,
              }}
            >
              <span className="burst-candy">{effect.candy}</span>
              <i className="burst-particle particle-one" />
              <i className="burst-particle particle-two" />
              <i className="burst-particle particle-three" />
              <i className="burst-particle particle-four" />
              <i className="burst-particle particle-five" />
              <i className="burst-particle particle-six" />
            </div>
          ))}

          {floatingScore && (
            <div key={floatingScore.id} className="floating-score">
              +{floatingScore.points} POINTS
              {floatingScore.cascades > 1 && (
                <span> ✨ CASCADE x{floatingScore.cascades}</span>
              )}
            </div>
          )}
        </div>

        {isPaused && (
          <div className="pause-overlay">
            <div className="pause-card">
              <span className="pause-icon">⏸️</span>
              <h2>PARTIE EN PAUSE</h2>
              <p>Prends ton temps !</p>
              <button
                className="pause-resume-button"
                onClick={togglePause}
              >
                ▶️ Reprendre
              </button>
            </div>
          </div>
        )}
      </main>

      {gameStatus !== 'playing' && (
        <div className="game-over-message">
          <h2>
            {gameStatus === 'won' ? '🎉 VICTOIRE !' : '😢 PARTIE TERMINÉE'}
          </h2>
          <p>Score final : {score.toLocaleString('fr-FR')}</p>
          <p>
            Niveau {level} terminé !
          </p>

          {gameStatus === 'won' && (
            <div className="victory-reward">
              <div className="victory-stars">
                {'⭐'.repeat(levelRewardStars)}
                {'☆'.repeat(3 - levelRewardStars)}
              </div>

              <p className="victory-reward-title">
                RÉCOMPENSE DU NIVEAU
              </p>

              <p className="victory-reward-coins">
                🪙 +{levelRewardCoins} pièces
              </p>

              <p className="victory-total-coins">
                💰 Solde : {coins.toLocaleString('fr-FR')} pièces
              </p>
            </div>
          )}

          {gameStatus === 'won' ? (
            <button onClick={nextLevel}>
              🚀 Niveau suivant
            </button>
          ) : (
            <button onClick={newGame}>
              🔄 Réessayer le niveau {level}
            </button>
          )}
        </div>
      )}

      <button
        className="new-game-button"
        onClick={newGame}
      >
        🔄 Nouvelle partie
      </button>

      {confirmAction && (
        <div className="menu-confirm-overlay">
          <div className="menu-confirm-card" role="dialog" aria-modal="true">
            <div className="confirm-icon">
              {confirmAction === 'home' ? '🏠' : '🔄'}
            </div>

            <h2>
              {confirmAction === 'home'
                ? 'Retour à l’accueil ?'
                : 'Nouvelle partie ?'}
            </h2>

            <p>
              {confirmAction === 'home'
                ? 'La partie en cours sera interrompue.'
                : 'Ton score et tes mouvements actuels seront réinitialisés.'}
            </p>

            <div className="confirm-buttons">
              <button
                className="confirm-cancel"
                onClick={cancelConfirmation}
              >
                Annuler
              </button>

              <button
                className="confirm-accept"
                onClick={confirmMenuAction}
              >
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      <footer>
        © Mbida Mbida Camille — Tous droits réservés.
      </footer>
        </div>
      )}
    </>
  )
}

export default App
