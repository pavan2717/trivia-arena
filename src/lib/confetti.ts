import confetti from 'canvas-confetti'

export function fireConfetti() {
  void confetti({
    particleCount: 120,
    spread: 78,
    startVelocity: 44,
    gravity: 0.95,
    ticks: 180,
    origin: { y: 0.68 },
    colors: ['#34d399', '#6ee7b7', '#fbbf24', '#e5e7eb', '#22d3ee'],
  })
}
