// WaveJSON snippets covering the WaveDrom feature set (signal / assign / reg).
export const samples = {
    basic: `{ signal: [{ name: "Alfa", wave: "01.zx=ud.23.456789" }] }`,
    clocks: `{ signal: [
      { name: "pclk", wave: 'p.......' }, { name: "Pclk", wave: 'P.......' },
      { name: "nclk", wave: 'n.......' }, { name: "Nclk", wave: 'N.......' }, {},
      { name: 'clk0', wave: 'phnlPHNL' }, { name: 'clk1', wave: 'xhlhLHl.' },
      { name: 'clk2', wave: 'hpHplnLn' }, { name: 'clk3', wave: 'nhNhplPl' },
      { name: 'clk4', wave: 'xlh.L.Hx' } ] }`,
    data: `{ signal: [
      { name: "clk", wave: "P......" },
      { name: "bus", wave: "x.==.=x", data: ["head", "body", "tail", "data"] },
      { name: "bus2", wave: "x.34.5x", data: "a b c" },
      { name: "wire", wave: "0.1..0." } ] }`,
    gaps: `{ signal: [
      { name: "clk", wave: "p.....|..." },
      { name: "Data", wave: "x.345x|=.x", data: ["head", "body", "tail", "data"] },
      { name: "Request", wave: "0.1..0|1.0" }, {},
      { name: "Acknowledge", wave: "1.....|01." } ] }`,
    groups: `{ signal: [
      { name: 'clk', wave: 'p..Pp..P' },
      ['Master', ['ctrl', { name: 'write', wave: '01.0....' }, { name: 'read', wave: '0...1..0' }],
        { name: 'addr', wave: 'x3.x4..x', data: 'A1 A2' }, { name: 'wdata', wave: 'x3.x....', data: 'D1' }],
      {},
      ['Slave', ['ctrl', { name: 'ack', wave: 'x01x0.1x' }], { name: 'rdata', wave: 'x.....4x', data: 'Q2' }] ] }`,
    periodPhase: `{ signal: [
      { name: "CK", wave: "P.......", period: 2 },
      { name: "CMD", wave: "x.3x=x4x=x=x=x=x", data: "RAS NOP CAS NOP NOP NOP NOP", phase: 0.5 },
      { name: "ADDR", wave: "x.=x..=x........", data: "ROW COL", phase: 0.5 },
      { name: "DQS", wave: "z.......0.1010z." },
      { name: "DQ", wave: "z.........5555z.", data: "D0 D1 D2 D3" } ] }`,
    config: `{ signal: [
      { name: "clk", wave: "p...." }, { name: "Data", wave: "x345x", data: ["head", "body", "tail"] },
      { name: "Request", wave: "01..0" } ], config: { hscale: 2 } }`,
    headFoot: `{ signal: [
      { name: 'clk', wave: 'p....' }, { name: 'Data', wave: 'x345x', data: 'a b c' }, { name: 'Request', wave: '01..0' } ],
      head: { text: 'WaveDrom example', tick: 0, every: 2 },
      foot: { text: 'Figure 100', tock: 9 } }`,
    richText: `{ signal: [{ name: 'clk', wave: 'p.....PPPPp....' },
      { name: 'dat', wave: 'x....2345x.....', data: 'a b c d' }, { name: 'val', wave: '0....1...0.....' }],
      head: { text: ['tspan',
        ['tspan', { class: 'error h1' }, 'error '], ['tspan', { class: 'warning h2' }, 'warning '],
        ['tspan', { class: 'info h3' }, 'info '], ['tspan', { class: 'success h4' }, 'success '],
        ['tspan', { class: 'muted h5' }, 'muted '], ['tspan', { class: 'h6' }, 'h6 '], 'default ',
        ['tspan', { fill: 'pink', 'font-weight': 'bold', 'font-style': 'italic' }, 'pink-bold-italic']] },
      foot: { text: ['tspan', 'E=mc', ['tspan', { dy: '-5' }, '2'], ['tspan', { dy: '5' }, '. '],
        ['tspan', { 'font-size': '25' }, 'B '], ['tspan', { 'text-decoration': 'overline' }, 'over '],
        ['tspan', { 'text-decoration': 'underline' }, 'under '], ['tspan', { 'baseline-shift': 'sub' }, 'sub '],
        ['tspan', { 'baseline-shift': 'super' }, 'super ']], tock: -5 } }`,
    arrows: `{ signal: [
      { name: 'A', wave: '01........0....', node: '.a........j' },
      { name: 'B', wave: '0.1.......0.1..', node: '..b.......i' },
      { name: 'C', wave: '0..1....0...1..', node: '...c....h..' },
      { name: 'D', wave: '0...1..0.....1.', node: '....d..g...' },
      { name: 'E', wave: '0....10.......1', node: '.....ef....' } ],
      edge: ['a~b t1', 'c-~a t2', 'c-~>d time 3', 'd~-e', 'e~>f', 'f->g', 'g-~>h', 'h~>i some text', 'h~->j'] }`,
    sharpArrows: `{ signal: [
      { name: 'A', wave: '01..0..', node: '.a..e..' }, { name: 'B', wave: '0.1..0.', node: '..b..d.', phase: 0.5 },
      { name: 'C', wave: '0..1..0', node: '...c..f' }, { node: '...g..h' }, { node: '...I..J', phase: 0.5 },
      { name: 'D', wave: '0..1..0', phase: 0.5 } ],
      edge: ['b-|a t1', 'a-|c t2', 'b-|-c t3', 'c-|->e t4', 'e-|>f more text', 'e|->d t6', 'c-g', 'f-h',
        'g<->h 3 ms', 'I+J 5 ms', 'a<~>b', 'a<-~>c', 'c<-|>d', 'e<|->f', 'a-b', 'a<-|->f'] }`,
    overUnder: `{ signal: [
      { name: 'clk', wave: 'p....', over: '.0101', under: '1.0.1' },
      { name: 'bus', wave: 'x345x', data: 'a b c', over: '10...' } ] }`,
    piecewise: `{ signal: [
      { name: 'pw', wave: ['pw', { d: ['m', 0, 0, 'l', 1, 1, 'h', 2, 'l', 1, -1, 'h', 4] }] },
      { name: 'clk', wave: 'p.......' } ] }`,
    hbounds: `{ signal: [{ name: 'clk', wave: 'p........' }, { name: 'd', wave: 'x.3.4.5.x', data: 'a b c' }],
      config: { hbounds: [2, 7] }, head: { tick: 0 } }`,
    marksOff: `{ signal: [{ name: 'clk', wave: 'p....' }, { name: 'd', wave: '01.0.' }], config: { marks: false } }`,
    skinNarrow: `{ signal: [{ name: 'clk', wave: 'p......' }, { name: 'bus', wave: 'x.34.5x', data: 'a b c' }],
      config: { skin: 'narrow' } }`,
    skinLowkey: `{ signal: [{ name: 'clk', wave: 'p......' }, { name: 'bus', wave: 'x.34.5x', data: 'a b c' }],
      config: { skin: 'lowkey' } }`,
    skinDark: `{ signal: [{ name: 'clk', wave: 'p......', node: '.a...b' }, { name: 'bus', wave: 'x.34.5x', data: 'a b c' }],
      edge: ['a~>b lbl'], config: { skin: 'dark' } }`,
    skinNarrower: `{ signal: [{ name: 'clk', wave: 'p......' }, { name: 'bus', wave: 'x.3...x', data: 'a' }],
      config: { skin: 'narrower' } }`,
    skinNarrowerer: `{ signal: [{ name: 'clk', wave: 'p......' }, { name: 'bus', wave: 'x.3...x', data: 'a' }],
      config: { skin: 'narrowerer' } }`,
    strictJson: `{"signal":[{"name":"a","wave":"01.0"}]}`,
    comments: `// leading comment
    { signal: [ /* inline */ { name: 'a', wave: '01.0', }, ], }`,
    assignXor: `{ assign: [["out", ["|", ["&", ["~", "a"], "b"], ["&", ["~", "b"], "a"]]]] }`,
    assignGray: `{ assign: [
      ["g0", ["^", "b0", "b1"]], ["g1", ["^", "b1", "b2"]], ["g2", ["^", "b2", "b3"]], ["g3", ["=", "b3"]] ] }`,
    assignIec: `{ assign: [["out", ["XNOR", ["NAND", ["INV", "a"], ["NOR", "b", ["BUF", "c"]]],
      ["AND", ["XOR", "d", "e", ["OR", "f", "g"]], "h"]]]] }`,
    reg: `{ reg: [
      { name: 'IPO', attr: 'RO', bits: 8 }, { bits: 7 }, { name: 'BRK', attr: 'RW', bits: 5, type: 4 },
      { name: 'CPK', bits: 1 }, { name: 'Clear', bits: 3, type: 5 }, { bits: 8 } ] }`,
    regConfig: `{ reg: [
      { bits: 7, name: 0x37, attr: ['OP-IMM-32', 'LUI'] }, { bits: 5, name: 'rd', type: 2 },
      { bits: 20, name: 'imm[31:12]', type: 3 }, { bits: 32, name: 'word2', type: 6 } ],
      config: { bits: 64, lanes: 2, hspace: 600, vspace: 70, fontsize: 12, hflip: false, compact: true } }`
};
