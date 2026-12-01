/* Bench Tech: bench drills that generate fresh problems every time.
   Each generator returns { q, a (accepted answers, strings), unit, hints: [h1, h2], why }.
   Typed answers: numbers are compared with a small tolerance; text is compared without case or spaces. */
'use strict';
const DRILLS = (() => {
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const fmt = n => String(Math.round(n * 1000) / 1000);

  // Ohm's law and power. Values chosen so answers come out clean.
  function ohm() {
    const kind = pick(['V', 'I', 'R', 'P', 'Pvi', 'Ifromp']);
    if (kind === 'V') { const I = pick([0.5, 1, 1.5, 2, 2.5, 3, 4, 5]), R = pick([2, 4, 5, 6, 8, 10, 12, 20, 24]);
      return { q: `A circuit has **${fmt(I)} A** of current through **${R} Ω** of resistance. What is the voltage?`, a: [fmt(I * R)], unit: 'V',
        hints: ['Voltage is current times resistance.', `E = I × R = ${fmt(I)} × ${R}`], why: `E = I × R = ${fmt(I)} A × ${R} Ω = ${fmt(I * R)} V` }; }
    if (kind === 'I') { const R = pick([2, 4, 5, 6, 8, 10, 12, 20, 24]), I = pick([0.5, 1, 1.5, 2, 3, 4, 5]), V = I * R;
      return { q: `**${fmt(V)} V** is applied across **${R} Ω**. How much current flows?`, a: [fmt(I)], unit: 'A',
        hints: ['Current is voltage divided by resistance.', `I = E ÷ R = ${fmt(V)} ÷ ${R}`], why: `I = E ÷ R = ${fmt(V)} V ÷ ${R} Ω = ${fmt(I)} A` }; }
    if (kind === 'R') { const I = pick([0.5, 1, 2, 3, 4, 5, 6]), R = pick([2, 3, 4, 5, 6, 8, 10, 12]), V = I * R;
      return { q: `A **${fmt(V)} V** source pushes **${fmt(I)} A** through a load. What is the load's resistance?`, a: [fmt(R)], unit: 'Ω',
        hints: ['Resistance is voltage divided by current.', `R = E ÷ I = ${fmt(V)} ÷ ${fmt(I)}`], why: `R = E ÷ I = ${fmt(V)} V ÷ ${fmt(I)} A = ${fmt(R)} Ω` }; }
    if (kind === 'P') { const V = pick([3.3, 5, 12]), I = pick([1, 2, 3, 4, 5, 10]);
      return { q: `A drive draws **${fmt(I)} A** from the **${V} V** rail. How much power does it use?`, a: [fmt(V * I)], unit: 'W',
        hints: ['Power is voltage times current.', `P = E × I = ${V} × ${fmt(I)}`], why: `P = E × I = ${V} V × ${fmt(I)} A = ${fmt(V * I)} W` }; }
    if (kind === 'Pvi') { const I = pick([2, 3, 4, 5, 10]), R = pick([2, 3, 4, 5]);
      return { q: `**${I} A** flows through a **${R} Ω** resistor. How much power does it turn into heat?`, a: [fmt(I * I * R)], unit: 'W',
        hints: ['Use the power formula that only needs current and resistance.', `P = I² × R = ${I}² × ${R}`], why: `P = I² × R = ${I * I} × ${R} Ω = ${fmt(I * I * R)} W` }; }
    const V = pick([5, 12, 120]), P = V * pick([1, 2, 3, 4, 5]);
    return { q: `A **${P} W** device runs on **${V} V**. How much current does it draw?`, a: [fmt(P / V)], unit: 'A',
      hints: ['Rearrange the power formula to solve for current.', `I = P ÷ E = ${P} ÷ ${V}`], why: `I = P ÷ E = ${P} W ÷ ${V} V = ${fmt(P / V)} A` };
  }

  // Binary, hex and decimal (one byte)
  const bin = n => n.toString(2).padStart(8, '0');
  const hex = n => n.toString(16).toUpperCase().padStart(2, '0');
  function numbers() {
    const n = rnd(1, 255), kind = pick(['b2d', 'd2b', 'h2d', 'd2h', 'b2h', 'h2b']);
    const places = 'Place values for 8 bits: 128 64 32 16 8 4 2 1.';
    const nibble = 'Split the byte into two 4-bit halves (nibbles); each half is one hex digit (0-9, then A-F for 10-15).';
    const ones = b => b.split('').map((x, i) => x === '1' ? 128 >> i : 0).filter(Boolean).join(' + ');
    if (kind === 'b2d') return { q: `Convert binary **${bin(n)}** to decimal.`, a: [String(n)], unit: '', hints: [places, `Add the place values under each 1: ${ones(bin(n))}`], why: `${ones(bin(n))} = ${n}` };
    if (kind === 'd2b') return { q: `Convert decimal **${n}** to 8-bit binary.`, a: [bin(n), n.toString(2)], unit: '', hints: [places + ' Take the biggest one that fits, subtract, repeat.', `${n} = ${ones(bin(n))}. Put a 1 under each of those.`], why: `${n} = ${ones(bin(n))} → ${bin(n)}` };
    if (kind === 'h2d') return { q: `Convert hex **${hex(n)}** to decimal.`, a: [String(n)], unit: '', hints: ['The left digit counts 16s, the right digit counts 1s. A=10 … F=15.', `${hex(n)[0]} × 16 + ${hex(n)[1]}`], why: `${parseInt(hex(n)[0], 16)} × 16 + ${parseInt(hex(n)[1], 16)} = ${n}` };
    if (kind === 'd2h') return { q: `Convert decimal **${n}** to hex.`, a: [hex(n), n.toString(16).toUpperCase()], unit: '', hints: ['Divide by 16: the quotient is the left digit, the remainder is the right digit. 10-15 become A-F.', `${n} ÷ 16 = ${Math.floor(n / 16)} remainder ${n % 16}`], why: `${n} = ${Math.floor(n / 16)} × 16 + ${n % 16} → ${hex(n)}` };
    if (kind === 'b2h') return { q: `Convert binary **${bin(n)}** to hex.`, a: [hex(n), n.toString(16).toUpperCase()], unit: '', hints: [nibble, `${bin(n).slice(0, 4)} | ${bin(n).slice(4)}`], why: `${bin(n).slice(0, 4)} = ${hex(n)[0]}, ${bin(n).slice(4)} = ${hex(n)[1]} → ${hex(n)}` };
    return { q: `Convert hex **${hex(n)}** to 8-bit binary.`, a: [bin(n), n.toString(2)], unit: '', hints: ['Each hex digit becomes exactly 4 bits.', `${hex(n)[0]} → ?  ${hex(n)[1]} → ?  (8 4 2 1 in each half)`], why: `${hex(n)[0]} = ${bin(n).slice(0, 4)}, ${hex(n)[1]} = ${bin(n).slice(4)} → ${bin(n)}` };
  }

  // Metric prefixes: multiple choice, answer shown after two misses
  const PREFIX = [['kilo', 'k', '10³', 'thousand'], ['mega', 'M', '10⁶', 'million'], ['giga', 'G', '10⁹', 'billion'], ['tera', 'T', '10¹²', 'trillion'],
    ['milli', 'm', '10⁻³', 'thousandth'], ['micro', 'µ', '10⁻⁶', 'millionth'], ['nano', 'n', '10⁻⁹', 'billionth'], ['pico', 'p', '10⁻¹²', 'trillionth']];
  function prefixes() {
    const kind = pick(['sym', 'pow', 'conv', 'conv', 'bin']);
    if (kind === 'sym') { const p = pick(PREFIX); return { mc: true, q: `What does the prefix **${p[0]}** (${p[1]}) mean?`, opts: shuffle(PREFIX.filter(x => x !== p)).slice(0, 3).map(x => `${x[2]} (one ${x[3]})`).concat(`${p[2]} (one ${p[3]})`), a: [`${p[2]} (one ${p[3]})`], hints: ['Big prefixes go up by 1,000 each step: kilo, mega, giga, tera. Small ones go down: milli, micro, nano, pico.', `Count the steps from the base unit: each step is 3 powers of ten.`], why: `${p[0]} = ${p[2]}` }; }
    if (kind === 'pow') { const p = pick(PREFIX); return { mc: true, q: `Which prefix means **${p[2]}**?`, opts: shuffle(PREFIX.filter(x => x !== p)).slice(0, 3).map(x => x[0]).concat(p[0]), a: [p[0]], hints: ['Positive powers are the big prefixes; negative powers are the small ones.', 'Each prefix is 3 powers of ten from its neighbor.'], why: `${p[2]} = ${p[0]} (${p[1]})` }; }
    if (kind === 'conv') { const c = pick([['1 GHz', 'Hz', '1,000,000,000'], ['2.4 GHz', 'MHz', '2,400'], ['3,500 MHz', 'GHz', '3.5'], ['500 mA', 'A', '0.5'], ['1 ms', 'µs', '1,000'], ['5 ns', 'ps', '5,000'], ['0.25 A', 'mA', '250'], ['1.5 TB', 'GB', '1,500'], ['750 GB', 'TB', '0.75'], ['3.3 kΩ', 'Ω', '3,300']]);
      const v = Number(c[2].replace(/,/g, '')), show = n => n.toLocaleString('en-US', { maximumFractionDigits: 6 });
      const wrong = Array.from(new Set([v * 1000, v / 1000, v * 10, v / 10].map(show))).filter(w => w !== c[2]).slice(0, 3);
      return { mc: true, q: `**${c[0]}** = how many **${c[1]}**? (decimal prefixes)`, opts: wrong.concat(c[2]), a: [c[2]], hints: ['Each step between neighboring prefixes is ×1,000.', 'Going to a smaller unit makes the number bigger; going to a bigger unit makes it smaller.'], why: `${c[0]} = ${c[2]} ${c[1]}` }; }
    const b = pick([['kilobyte (KiB, binary)', '1,024 bytes'], ['megabyte (MiB, binary)', '1,048,576 bytes'], ['kilobyte (KB, decimal)', '1,000 bytes'], ['gigabyte (GiB, binary)', '1,073,741,824 bytes']]);
    const all = ['1,024 bytes', '1,048,576 bytes', '1,000 bytes', '1,073,741,824 bytes', '1,000,000 bytes'];
    return { mc: true, q: `One **${b[0]}** is:`, opts: shuffle(all.filter(x => x !== b[1])).slice(0, 3).concat(b[1]), a: [b[1]], hints: ['Base-2 sizes are powers of 2: 2¹⁰ = 1,024. Base-10 sizes are powers of 10.', 'Each binary step multiplies by 1,024.'], why: `1 ${b[0]} = ${b[1]}` };
  }

  // ATX 24-pin wire colors and voltages
  const RAILS = [['Orange', '+3.3 V'], ['Red', '+5 V'], ['Yellow', '+12 V'], ['Blue', '−12 V'], ['Purple', '+5 V standby (5VSB)'], ['Green', 'PS_ON (power on signal)'], ['Gray', 'Power Good (PWR_OK)'], ['Black', 'Ground (0 V)']];
  function rails() {
    const r = pick(RAILS);
    if (Math.random() < .5) return { mc: true, q: `On an ATX 24-pin connector, what does the **${r[0].toLowerCase()}** wire carry?`, opts: shuffle(RAILS.filter(x => x !== r)).slice(0, 3).map(x => x[1]).concat(r[1]), a: [r[1]], hints: ['The three main positive rails are +3.3 V, +5 V and +12 V; standby and the signals have their own colors.', 'Warm colors (orange, red, yellow) are the main rails, lowest to highest voltage.'], why: `${r[0]} = ${r[1]}` };
    return { mc: true, q: `Which wire color is **${r[1]}** on an ATX 24-pin connector?`, opts: shuffle(RAILS.filter(x => x !== r)).slice(0, 3).map(x => x[0]).concat(r[0]), a: [r[0]], hints: ['Orange, red and yellow climb from 3.3 V to 12 V.', 'Purple is always on (standby); green turns the supply on; gray says the power is good.'], why: `${r[1]} = ${r[0]}` };
  }

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  return {
    shuffle,
    list: [
      { id: 'ohm', title: 'Ohm\'s law & power', sub: 'E = I × R, P = E × I', icon: 'bolt', gen: ohm, ch: 5, intro: 'Typed answers. Hints walk you to the formula, then the numbers. After both hints and two more misses, the answer is shown and you type it in.' },
      { id: 'numbers', title: 'Binary & hex', sub: 'One byte at a time', icon: 'hex', gen: numbers, ch: 1, intro: 'Convert between binary, decimal and hexadecimal. Hex can be typed in upper or lower case.' },
      { id: 'prefixes', title: 'Metric prefixes', sub: 'kilo to pico, KB vs KiB', icon: 'ruler', gen: prefixes, ch: 1, intro: 'Prefix families and conversions. After two misses the right answer is highlighted and you pick it yourself.' },
      { id: 'rails', title: 'ATX 24-pin voltages', sub: 'Wire color ⇄ rail', icon: 'plug', gen: rails, ch: 5, intro: 'Know each wire before you put a meter probe in the connector.' }
    ],
    check(p, val) {
      const v = String(val).trim().replace(/,/g, '').replace(/\s+/g, '').toLowerCase();
      return p.a.some(a => { const t = String(a).replace(/,/g, '').replace(/\s+/g, '').toLowerCase(); if (t === v) return true;
        const x = parseFloat(v), y = parseFloat(t); return !isNaN(x) && !isNaN(y) && /^-?[\d.]+$/.test(v) && /^-?[\d.]+$/.test(t) && Math.abs(x - y) < 0.011; });
    }
  };
})();
if (typeof module !== 'undefined') module.exports = DRILLS;
