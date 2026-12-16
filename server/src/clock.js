// Часовник на сървъра. В демо режим може да се превърти, за да се покажат всички статуси за секунди.
// Отместването живее в паметта и се нулира при рестарт на сървъра.
let offsetMs = 0;

export const now = () => new Date(Date.now() + offsetMs);

export function setNow(date) {
  offsetMs = date.getTime() - Date.now();
}

export function resetClock() {
  offsetMs = 0;
}

export const isSimulated = () => offsetMs !== 0;
