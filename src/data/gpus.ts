// Board power (W) and the PSU the card's maker recommends, by GPU model. The more specific name goes first
// (Ti SUPER before Ti before SUPER before the plain card). Unknown cards skip the power check.
export const GPU_SPECS: [RegExp, number, number][] = [
  [/rtx\W*5090/i, 575, 1000], [/rtx\W*5080/i, 360, 850], [/rtx\W*5070\W*ti\b/i, 300, 750], [/rtx\W*5070/i, 250, 650],
  [/rtx\W*5060\W*ti\b/i, 180, 600], [/rtx\W*5060/i, 145, 550], [/rtx\W*5050/i, 130, 550],
  [/rtx\W*4090/i, 450, 850], [/rtx\W*4080/i, 320, 750], [/rtx\W*4070\W*ti\b/i, 285, 700], [/rtx\W*4070\W*super/i, 220, 650], [/rtx\W*4070/i, 200, 650],
  [/rtx\W*4060\W*ti\b/i, 160, 550], [/rtx\W*4060/i, 115, 550],
  [/rtx\W*3090\W*ti\b/i, 450, 850], [/rtx\W*3090/i, 350, 750], [/rtx\W*3080\W*ti\b/i, 350, 750], [/rtx\W*3080/i, 320, 750], [/rtx\W*3070\W*ti\b/i, 290, 750], [/rtx\W*3070/i, 220, 650],
  [/rtx\W*3060\W*ti\b/i, 200, 600], [/rtx\W*3060/i, 170, 550], [/rtx\W*3050/i, 130, 550],
  [/rtx\W*20[78]0/i, 250, 650], [/rtx\W*2060/i, 160, 500],
  [/gtx\W*1660/i, 125, 450], [/gtx\W*1650/i, 75, 300], [/gtx\W*1080/i, 250, 600], [/gtx\W*1070/i, 150, 500], [/gtx\W*1060/i, 120, 400], [/gtx\W*1050/i, 75, 300],
  [/rx\W*9070\W*xt/i, 304, 750], [/rx\W*9070/i, 220, 650], [/rx\W*9060\W*xt/i, 160, 450],
  [/rx\W*7900\W*xtx/i, 355, 800], [/rx\W*7900\W*xt/i, 315, 750], [/rx\W*7900\W*gre/i, 260, 650], [/rx\W*7800/i, 263, 700], [/rx\W*7700/i, 245, 650],
  [/rx\W*7600\W*xt/i, 190, 600], [/rx\W*7600/i, 165, 550],
  [/rx\W*69[05]0/i, 320, 850], [/rx\W*6800/i, 250, 700], [/rx\W*67[05]0/i, 230, 650], [/rx\W*6650/i, 180, 500], [/rx\W*6600/i, 150, 450], [/rx\W*6500/i, 107, 400],
  [/arc\W*b580/i, 190, 600], [/arc\W*b570/i, 150, 550], [/arc\W*a7[57]0/i, 225, 650], [/arc\W*a580/i, 185, 500],
  [/rx\W*5700/i, 225, 600], [/rx\W*5600/i, 150, 450], [/rx\W*5500/i, 130, 450], [/rx\W*580(?!\d)/i, 185, 500], [/rx\W*570(?!\d)/i, 150, 450], [/gt\W*1030/i, 30, 300],
  // workstation cards ("Quadro RTX A1000", "RTX PRO 2000", "RTX 4000 Ada")
  [/rtx\W*a1000/i, 50, 300], [/rtx\W*a2000/i, 70, 300], [/rtx\W*a4000/i, 140, 450], [/rtx\W*pro\W*2000/i, 70, 300], [/rtx\W*pro\W*4000/i, 140, 450],
  [/rtx\W*4000\W*ada/i, 130, 450], [/rtx\W*4500\W*ada/i, 210, 550], [/rtx\W*5000\W*ada/i, 250, 650],
];
