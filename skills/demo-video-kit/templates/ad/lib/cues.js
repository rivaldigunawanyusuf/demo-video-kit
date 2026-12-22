// Film time. "3:1.5-0.1" means bar 3, beat 1.5, minus 0.1 s. A number is plain seconds.
export function clock({ bpm, start, beats = 4 }) {
  const beat = 60 / bpm;
  return (when) => {
    if (typeof when === 'number') return when;
    const m = /^(\d+):(\d+(?:\.\d+)?)([+-]\d*\.?\d+)?$/.exec(when);
    if (!m) throw new Error(`Bad time "${when}". Use seconds or "bar:beat+offset".`);
    return start + (m[1] * beats + +m[2]) * beat + +(m[3] || 0);
  };
}
