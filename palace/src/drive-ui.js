export const design = `<style>
#racing{width:100vw;height:100dvh;max-width:none;max-height:none;overflow:hidden;background:#0b1721;color:#fffaf1;position:fixed;inset:0;border:0;border-radius:0;padding:0;margin:0;touch-action:none;user-select:none;-webkit-user-select:none;font:500 15px/1.3 system-ui, sans-serif;--acid:#dbff72;--glass:#0c161fc9;--g:clamp(14px,3.6vw,56px)}
#racing *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#racing [hidden]{display:none!important}
#racing canvas,#racing .layer{position:absolute;inset:0;width:100%;height:100%;z-index:0}
#racing .layer{z-index:1}
#racing button{font:inherit;cursor:pointer;font-weight:700;background:var(--glass);border:1px solid #ffffff36;border-radius:14px;padding:11px 15px;color:inherit;touch-action:none;text-align:center;line-height:1.24;min-height:42px;box-shadow:0 5px 22px #0002}
#racing button:hover{border-color:#fff9}
#racing button:active,#racing button.pressed{background:#e2ff97;color:#081414;transform:scale(.96)}
#racing .lime,#racing .choice.sel{background:var(--acid);color:#15221d;border-color:transparent}
#racing .raceRow{display:flex;align-items:center;gap:9px}
#racing .raceBar{position:absolute;top:max(16px,var(--поле-верх, env(safe-area-inset-top)));left:var(--g);right:var(--g);justify-content:space-between;z-index:3}
#racing .raceBar button{font-size:13px}
#racing #garage{background:linear-gradient(90deg,#05121cee,rgba(8,19,28,.65) 29%,transparent 68%),linear-gradient(0deg,#0b0d15aa,transparent 25%);display:flex;align-items:center;padding:70px var(--g) 10px}
#racing .menu{width:clamp(320px,35vw,465px)}
#racing small{display:block;font-size:11px;letter-spacing:.17em;font-weight:800;text-transform:uppercase;color:var(--acid)}
#racing h1{font:italic 1000 clamp(52px,8.1vw,126px)/.98 system-ui;letter-spacing:-.07em;text-transform:uppercase;margin:4px 0 3vh}
#racing .choice{display:flex;align-items:center;width:100%;gap:15px;text-align:left;background:#131f28e0;font-size:clamp(17px,1.57vw,24px);padding:clamp(13px,2.1vh,24px) 18px;margin:9px 0}
#racing .choice i{font-size:24px;letter-spacing:-.07em;opacity:.66}
#racing .choice span{font-size:13px;font-weight:530;opacity:.84;display:block;margin-top:4px}
#racing #ignite{width:100%;background:#fffaf1;color:#172126;font-size:17px;margin-top:1.6vh;padding:16px}
#racing #model{position:absolute;right:var(--g);bottom:5vh;text-align:right;font-size:18px;font-weight:700;text-shadow:0 1px 5px #000}
#racing #dash{pointer-events:none;background:linear-gradient(0deg,#070b14a3,transparent 22%,transparent 78%,#060a135e);font-variant-numeric:tabular-nums;text-shadow:0 1px 7px #0008}
#racing #dash button{pointer-events:auto}
#racing #statusD{position:absolute;top:24px;left:var(--g);font-size:20px;font-weight:800;letter-spacing:-.04em}
#racing #statusD span{font-size:13px;letter-spacing:.03em;display:block}
#racing #trackBar{position:absolute;left:30%;top:38px;width:37%;background:#fffeea4f;height:4px}
#racing #trackBar i,#racing #power i{display:block;position:relative;height:100%;background:var(--acid)}
#racing #trackBar i:after{position:absolute;content:'';right:-5px;top:-3px;background:white;width:10px;height:10px;border-radius:50%}
#racing #trackBar span{display:block;text-align:center;margin-top:8px;font-size:13px;font-weight:bold}
#racing #readD{position:absolute;right:var(--g);bottom:5%;text-align:right}
#racing #kmh{font:italic 900 clamp(38px,6vw,90px)/1 system-ui;letter-spacing:-.06em}
#racing #power{width:130px;height:5px;background:#fff4;margin-top:10px}
#racing #keysD{position:absolute;left:var(--g);bottom:5%;font-size:13px}
#racing #keysD b{color:var(--acid)}
#racing #hintD{position:absolute;left:50%;transform:translateX(-50%);top:19%;text-align:center;font-weight:800;font-size:16px;background:#0b1521ca;padding:8px 16px;border-radius:16px;white-space:nowrap}
#racing #pauseD,#racing #loadingD{background:#040a13a1;z-index:5;display:grid;place-items:center;padding:14px}
#racing .sheet{padding:25px;border-radius:24px;background:#0a1823ee;max-height:96dvh;width:min(410px,100%);overflow:auto;touch-action:pan-y;border:1px solid #fff2}
#racing h2{margin:6px 0 10px;font-size:30px}
#racing #statsD{margin:10px 0 21px;color:#ccdae3}
#racing .sheet button{flex:1;margin:3px 0;width:100%}
#racing #touchD{display:none;position:absolute;bottom:max(20px,var(--поле-низ, env(safe-area-inset-bottom)));left:var(--g);right:var(--g);justify-content:space-between;align-items:end}
#racing #touchD button{height:clamp(60px,10vw,88px);width:clamp(55px,8.8vw,85px);font-size:24px;padding:0;border-radius:22px}
#racing #touchD button[data-hold=up]{height:clamp(79px,13vw,119px);background:#c5ff799c;color:#10201e;font-size:16px}
#racing #touchD button[data-hold=boost]{position:absolute;right:0;bottom:calc(100% + 10px);font-size:12px;height:43px;border-radius:13px;color:var(--acid)}
@media(pointer:coarse),(max-width:750px){
#racing #touchD{display:flex}
#racing #keysD{display:none}
#racing #readD{bottom:26px;right:50%;transform:translateX(50%);text-align:center}
#racing #kmh{font-size:36px}
#racing #power{width:68px;margin-top:3px}
#racing .raceBar{top:12px}
#racing #statusD{top:13px;font-size:16px}
#racing #statusD span{font-size:11px}
#racing #trackBar{left:4%;width:92%;top:68px}
#racing #hintD{top:26%;font-size:13px}
#racing .raceBar button{padding:8px 11px;font-size:12px}
}
@media(max-width:620px) and (orientation:portrait){
#racing #garage{align-items:end;background:linear-gradient(0deg,#071623 0%,#07131fba 35%,transparent 65%);padding-bottom:max(22px,var(--поле-низ, env(safe-area-inset-bottom)))}
#racing .menu{width:100%}
#racing h1{margin:2px 0 12px;font-size:clamp(38px,6vh,62px)}
#racing #model{right:var(--g);bottom:calc(232px + 4.6vh);font-size:14px}
#racing #model small{font-size:9px}
#racing .choice{padding:14px}
#racing #ignite{margin-top:4px}
#racing #readD small{font-size:9px}
}
@media(max-height:490px){
#racing #garage{padding-top:57px}
#racing h1{font-size:32px;margin:0 0 5px}
#racing .choice{padding:8px 13px;margin:6px 0;font-size:15px}
#racing .choice span{font-size:11px}
#racing #ignite{padding:9px;margin-top:0;font-size:14px}
#racing .menu{width:292px}
#racing .menu small{display:none}
#racing #trackBar{left:31%;width:28%;top:29px}
#racing #model{font-size:13px}
#racing .sheet{padding:14px 20px}
#racing h2{font-size:23px}
#racing #statsD{margin:6px 0 10px;font-size:13px}
}
@media(max-width:415px){
#racing .raceBar,#racing .raceBar .raceRow{gap:5px}
#racing .raceBar button{padding:7px 9px;font-size:11px;min-height:39px;border-radius:12px}
#racing #statusD{font-size:14px;max-width:37%}
#racing #holdD,#racing #resetD{min-width:35px}
#racing #model{bottom:calc(231px + 4.6vh)}
}
@media(max-width:360px){
#racing #touchD .raceRow{gap:4px}
#racing #touchD button{width:47px}
#racing #model{display:none}
#racing .raceBar button{padding:6px 7px}
#racing #statusD{font-size:12px}
}
@media(max-height:420px) and (orientation:landscape){
#racing #hintD{top:19%}
#racing #touchD button{height:55px}
#racing #touchD button[data-hold=up]{height:73px}
#racing #touchD button[data-hold=boost]{bottom:calc(100% + 6px)}
#racing #model{bottom:3vh}
#racing .sheet{max-height:91dvh}
}
</style>
<div class="raceRow raceBar"><button id="exitD">‹ &nbsp; Во дворец</button><div class=raceRow style="margin-left:auto"><button id="nightD">Ночь</button><button id="wetD">Дождь</button><button id="gearD">Настройки</button><button id="resetD" aria-label="На дорогу">↺</button><button id="holdD" aria-label="Пауза">Ⅱ</button></div></div>
<div class=layer id=garage><div class=menu>
<small>Ход Конём &nbsp; / &nbsp; Автоклуб</small><h1>Гонки</h1>
<button id=rideD class="choice sel"><i>01</i><div>Свободная езда<span>ВАЗ-2109 · Открытый мир</span></div></button>
<button id=sportD class=choice><i>02</i><div>Горный спринт<span>12 км · 5 соперников · Турбо</span></div></button>
<button id=ignite>Выехать &nbsp; →</button></div>
<div id=model><small>Классика &nbsp; / &nbsp; 01</small>ВАЗ-2109</div></div>
<div class=layer id=dash hidden><div id=statusD></div><div id=trackBar><i id=distD></i><span id=checkD></span></div>
<div id=hintD hidden></div><div id=readD><div id=wear hidden style="font-weight:750;font-size:12px;background:#081119aa;padding:4px;border-radius:6px"></div><div id=kmh></div><small id=unitsD>км/ч</small><div id=power><i id=juice></i></div></div>
<div id=keysD><b>WASD</b> или <b>↑ ↓ ← →</b> &nbsp; Ехать &nbsp; · &nbsp; <b>R</b> На дорогу &nbsp; · &nbsp; <b>Esc</b> Пауза <span id=boostWord> · <b>Shift</b> Турбо</span></div>
<div id=touchD><div class=raceRow><button data-hold=left>‹</button><button data-hold=right>›</button></div><div class=raceRow><button data-hold=boost>ТУРБО</button><button data-hold=down>↓</button><button data-hold=up>ГАЗ</button></div></div></div>
<div class=layer id=pauseD hidden><div class=sheet><small id=badgeD>Автоклуб</small><h2 id=titleD>Пауза</h2><div id=statsD></div><button id=resumeD class=lime>Продолжить</button>
<div class=raceRow><button id=qualityD>Авто</button><button id=soundD>Звук</button></div><div class=raceRow><button id=retryD>Заново</button><button id=homeD>В гараж</button></div><button id=returnD>Во дворец</button></div></div>
<div class=layer id=loadingD>Готовим маршрут…</div>`
