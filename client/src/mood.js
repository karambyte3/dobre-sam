// Настроение след „Добре съм“ (по желание)
export const MOODS = [
  { value: 'good', emoji: '😊', label: 'Добре' },
  { value: 'ok', emoji: '😐', label: 'Горе-долу' },
  { value: 'bad', emoji: '😟', label: 'Зле' },
];

export const moodOf = (value) => MOODS.find((m) => m.value === value) || null;

// „1 пореден ден“ / „5 поредни дни“
export const streakText = (n) => `🔥 ${n} ${n === 1 ? 'пореден ден' : 'поредни дни'} добре`;
