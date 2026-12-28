export const ui = `
<style>
#flight,#flight *{box-sizing:border-box;user-select:none;-webkit-user-select:none;touch-action:none;-webkit-tap-highlight-color:transparent}
#flight{position:fixed;inset:0;width:100vw;height:100dvh;padding:0;margin:0;max-width:none;max-height:none;border:none;border-radius:0;overflow:hidden;color:#fff;background:#102033;font:16px/1.4 "Segoe UI",Arial,sans-serif;text-align:left;--gold:#ffca61;--pad:max(18px,4.3vmin);--dark:#09172ae6}
#flight [hidden]{display:none!important}
#flight canvas,#flight .layer{position:absolute;inset:0;width:100%;height:100%;z-index:0;pointer-events:none}
#flight .layer{z-index:1;pointer-events:auto}
#flight button{appearance:none;color:white;background:#091a2ca3;font:700 14px/1.2 Arial,sans-serif;letter-spacing:.01em;padding:13px 17px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;gap:10px;border:1px solid #e5f3ff52;cursor:pointer;min-height:42px;box-shadow:none;margin:0;width:auto;white-space:nowrap}
#flight button:hover{background:#25445cca}
#flight button:active,#flight .held{background:#ffd172;color:#0b1b30;transform:scale(.96)}
#flight button:focus-visible{outline:3px solid white}
#flight .primary{background:var(--gold);border-color:#ffe6a7;color:#0a1c31}
#flight .primary:hover{background:#ffde8e}
#flight .shade{background:linear-gradient(90deg,rgba(3,15,34,.92),rgba(6,21,41,.68) 31%,transparent 69%),linear-gradient(0deg,#031326a8,transparent 29%);display:flex;align-items:center;padding:6vw}
#flight .mark{position:absolute;left:6vw;top:6vh;font-size:12px;font-weight:750;letter-spacing:.19em;display:flex;align-items:center;gap:13px}
#flight .mark svg{width:50px;fill:var(--gold)}
#flight .strip{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
#flight .box{position:relative;max-width:470px;width:48vw}
#flight .label{color:var(--gold);font:700 11px/1.4 Arial;letter-spacing:.18em;text-transform:uppercase;display:flex;align-items:center;gap:10px}
#flight .label:before{content:'';height:2px;background:var(--gold);width:29px}
#flight .title{font:1000 italic clamp(36px,min(6.6vw,10.6vh),106px)/1.22 Arial,sans-serif;letter-spacing:-.035em;margin:15px 0;color:white;text-transform:uppercase}
#flight .title i{color:var(--gold)}
#flight .copy{font-size:clamp(14px,1.65vw,19px);line-height:1.45;color:#e7f2ff;margin:0 0 23px;max-width:370px;text-wrap:balance}
#flight .mode{font-size:16px;padding:16px 20px}
#flight .minor{border:0;background:none;padding:9px 0;opacity:.9;min-height:36px}
#flight .under{margin-top:14px;gap:20px}
#flight .right{position:absolute;right:var(--pad);top:max(var(--pad),var(--поле-верх, env(safe-area-inset-top)));display:flex;gap:8px;z-index:4}
#flight .info{display:flex;justify-content:center;align-items:center;background:#031126aa;padding:12px}
#flight .paper{border-radius:18px;background:linear-gradient(130deg,#172e48,#0b192e);padding:clamp(16px,4vmin,36px);border:1px solid #b4d7ff3b;width:480px;max-width:100%;max-height:95dvh;overflow:auto;touch-action:pan-y;color:#d7e6f7;box-shadow:0 20px 60px #020d2280}
#flight .paper *{touch-action:pan-y}
#flight .heading{font:bold 30px/1.09 Arial;letter-spacing:-.04em;color:white;margin:13px 0 19px}
#flight .item{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:10px 0;border-bottom:1px solid #b4d7ff26;font-size:14px}
#flight .item b{color:white;text-align:right}
#flight .paper .strip{margin-top:19px}
#flight .paper p{margin:14px 0;font-size:15px;color:#d6e4f3}
#flight #aChart{position:relative;inset:auto;width:min(90%,42dvh);height:auto;margin:12px auto;display:block;border-radius:8px;border:1px solid #86ddff62}
#flight .controls{display:flex;justify-content:space-between;align-items:flex-end;padding:var(--pad);pointer-events:none}
#flight .controls>*{pointer-events:auto}
#flight #stickA{border:2px solid #fff7;width:clamp(99px,21vmin,149px);aspect-ratio:1;border-radius:50%;background:radial-gradient(#08193288,#10203644);display:grid;place-items:center}
#flight #stickA span{border:2px solid #fffd;background:#f5f6f799;width:40%;height:40%;border-radius:50%;box-shadow:0 3px 10px #1115}
#flight #triggers{display:grid;grid-template-columns:auto auto;align-items:end;gap:8px}
#flight #triggers button{padding:11px;font-size:12px;border-radius:12px}
#flight #aFire{height:70px;grid-row:1/3;grid-column:2;align-self:center;min-width:74px;border-radius:50%;background:#ffbd52e6;color:#17243b}
#flight .foot{position:absolute;bottom:5vh;left:6vw;color:#c9d9ef;letter-spacing:.065em;font-size:12px}
#flight .state{position:absolute;top:45%;left:50%;transform:translate(-50%,-50%);color:white;font-weight:bold;text-align:center;width:90%}
@media(max-aspect-ratio:1/1){
 #flight .shade{align-items:end;padding:24px 6vw max(22px,5dvh);background:linear-gradient(0deg,#061425 2%,#081930c2 35%,transparent 73%),linear-gradient(180deg,#08193088,transparent 15%)}
 #flight .box{width:100%;max-width:100%}#flight .title{font-size:min(10.5vw,6.4dvh)}#flight .title br{display:none}
 #flight .copy{font-size:14px;margin-bottom:15px}#flight .mode{font-size:14px;padding:14px 13px}
 #flight .mark{font-size:10px;top:var(--pad);gap:5px;height:42px}#flight .mark svg{width:32px}
 #flight .foot{display:none}#flight .under{margin-top:7px}
 #flight .right button{padding:10px;font-size:12px}
}
@media(max-height:540px) and (orientation:landscape){
 #flight .mark{top:4vh;font-size:10px}#flight .mark svg{width:34px}
 #flight .foot{display:none}#flight .title{font-size:9.7vh;margin:8px 0}#flight .copy{font-size:13px;margin-bottom:12px}#flight .mode{font-size:13px;padding:12px}
 #flight .under{margin-top:1px}#flight .box{top:4vh;width:58vw}#flight button{min-height:36px;padding:9px 13px}
}
@media(max-width:370px){#flight .right{right:8px;gap:4px}#flight .right button{padding:7px;font-size:11px}#flight .mark{letter-spacing:.06em;left:10px}#flight .mode{padding:10px;font-size:13px}#flight .strip{gap:6px}#flight .under{gap:22px}}
@media(max-height:360px){#flight .mark,#flight .foot{display:none}#flight .box{top:0}#flight .title{line-height:1.1;font-size:9.1vh}}
#flight .airNick{pointer-events:none;position:absolute;z-index:2;color:#b9f7ff;max-width:min(43vw,213px);text-overflow:ellipsis;white-space:nowrap;overflow:hidden;font:700 clamp(11px,1.9vmin,14px)/1.25 Arial,sans-serif;background:#04172fe8;border:1px solid #6fdfed;border-radius:18px;padding:4px 11px;transform:translate(-50%,-100%);box-shadow:0 2px 12px #071c354d;letter-spacing:.02em}
#flight .airNick.me{background:#09192de8;color:#fff9ea;border-color:#ffd174}
#flight .airNick.me:before{content:'';display:inline-block;width:6px;height:6px;border-radius:100%;background:#ffca61;margin:0 7px 2px 0}
#flight #pilotField{width:100%;font:600 18px Arial;touch-action:auto;user-select:text;-webkit-user-select:text;border:1px solid #779db5;border-radius:10px;background:#0c1e31;color:white;padding:13px}
#flight .briefLevel{white-space:normal;text-align:left;display:grid;grid-template-columns:35px 1fr;justify-content:stretch;gap:2px 9px;width:100%;margin:9px 0;padding:14px 12px}
#flight .briefLevel strong{font:bold 17px/1.28 Arial}
#flight .briefLevel small{color:#d3dfed;font:13px/1.38 Arial}
#flight .briefLevel b{grid-row:1/3;align-self:start;color:#ffdb84;font-size:20px}
#flight .briefLevel em{grid-column:2;color:#71eee4;font:700 12px/1.38 Arial}
#flight .briefLevel:hover{background:#1d3952}
#flight .under{gap:14px}
#flight .under button{font-size:13px}
@media(max-width:420px){#flight .under{gap:9px}#flight .under button{font-size:11px}}
@media(max-height:430px){#flight .airNick{padding:2px 9px}}
#flight .airNick.port:before{content:'‹ ';color:#93f6ff}
#flight .airNick.starboard:after{content:' ›';color:#93f6ff}
@media(max-height:440px) and (orientation:landscape){
 #flight .paper{padding:13px 18px}
 #flight .heading{font-size:22px;margin:4px 0 8px}
 #flight .briefLevel{padding:8px 10px;margin:5px 0;gap:0 5px}
 #flight .briefLevel small{font-size:12px}
 #flight .briefLevel strong{font-size:14px}
 #flight .paper .strip{margin-top:9px}
}
</style>
<div class="layer shade" hidden id="hangar">
<div class="mark"><svg viewBox="0 0 64 32"><path d="M0 5h19L25 12H7zm64 0H45L39 12h18zM9 15h15l5 6H15zm46 0H40l-5 6h14zM32 0l6 10-6 21-6-21z"/></svg>ХОД КОНЁМ</div>
<div class="box"><div class="label">Северный фьорд</div>
<div class="title">Воздушный <br><i>бой</i></div>
<div class="copy">Три боевые миссии и свободный полёт над горными проливами.</div>
<div class="strip"><button class="primary mode" id="aPlay">Миссии &nbsp; ›</button><button class="mode" id="aFree">Свободный полёт</button></div>
<div class="strip under"><button id="aPilot" class="minor">Мой ник</button><button id="aHelp" class="minor">Управление</button><button id="aQuality" class="minor"></button></div></div>
<div class="foot">03 &nbsp; / &nbsp; ИГРОВОЙ ЭТАЖ &nbsp; &nbsp; &nbsp; • &nbsp; &nbsp; &nbsp; 60 × 60 КМ</div></div>
<div id="aTop" class="right" hidden><button id="aExit">‹ &nbsp; Во дворец</button><button id="aSound"></button><button id="aPause">Ⅱ</button></div>
<div class="layer controls" id="controlsA" hidden>
<div id="stickA"><span></span></div>
<div id="triggers"><button id="aBoost">Форсаж</button><button id="aFire">Пуск</button><button id="aFlares">Ловушки</button><button id="aSlow">Тормоз</button></div></div>
<div class="layer info" id="briefA" hidden><div class="paper"></div></div>
<div class="state" id="aWait">Прокладываем маршрут…</div>
`
