// Lazy Beijing walking UI. Do not create a second map or a satellite tile queue.
window.newWalk=function(switchToBike,available){
 const host=document.createElement('div'),ink=document.createElement('canvas')
 host.id='walkUI';ink.id='walkMap'
 const root=host.attachShadow({mode:'open'})
 root.innerHTML="<style>*{box-sizing:border-box} [hidden]{display:none!important}\n:host{--ink:#172a30;--sub:#627377;--border:#dde5e3;--paper:#fff;--lite:#f1f5f4;--accent:#087661;--tint:#e2f5ef;--gap:20px;--width:348px;--shadow:0 4px 18px #123f4920,0 1px 4px #13383b21;--left:calc(var(--width) + var(--gap)*2);--floor:36px}\n#walkBody{margin:0;font:14px/1.5 -apple-system,BlinkMacSystemFont,\"Segoe UI\",\"PingFang SC\",\"Microsoft Yahei\",sans-serif;background:#aed8e6;color:var(--ink);font-variant-numeric:tabular-nums}\n#walkBody,h1,h2,h3,p{margin:0}h1{font-size:19px;letter-spacing:-.5px}h2{font-size:18px}h3{font-size:15px}a,button{color:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent}button,input,select{font:inherit;border:0;background:none;color:inherit}button{padding:0;display:inline-flex;align-items:center;justify-content:center;gap:6px;font-weight:600;transition:background .16s,transform .16s}button:disabled{opacity:.45;cursor:default}button:active:not(:disabled){transform:scale(.965)}:focus-visible{outline:3px solid #4ca78b}button svg,a svg,i svg{width:19px;height:19px;flex:none;vertical-align:middle}a:hover{color:var(--accent)}.muted,small{color:var(--sub);font-size:12px}\n#map{position:fixed;inset:0}#map canvas:focus{outline:0}\n.box,#nav button,#tools button,#collapse,#legend,#msg{position:fixed;box-shadow:var(--shadow);background:var(--paper);border-radius:19px}\n#panel{top:var(--gap);left:var(--gap);width:var(--width);bottom:var(--floor);display:flex;flex-direction:column;overflow:hidden;transition:transform .22s}\nheader,nav,.row,#tabs,#stats,footer{display:flex;align-items:center;gap:8px}\nheader{padding:16px 16px 10px}header button,.row h2+button{margin-left:auto;color:var(--sub);min-width:28px;min-height:32px}\nnav{background:var(--lite);margin:0 16px 14px;padding:3px;border-radius:12px;gap:0}\nnav a{display:flex;align-items:center;justify-content:center;gap:7px;flex:1;font-size:13px;font-weight:600;line-height:34px;color:var(--sub)}\nnav [aria-current]{background:var(--paper);color:var(--accent);box-shadow:0 1px 5px #18362b1e;border-radius:10px}\n#browse{flex:1;display:flex;flex-direction:column;min-height:0}#filters{padding:0 16px}\n#search{display:flex;align-items:center;background:var(--lite);border-radius:12px;gap:9px;padding:10px 12px;color:var(--sub)}\n#q{width:100%;font-size:14px;outline:0;color:var(--ink)}\n.row{margin-top:10px;flex-wrap:wrap}.row>*{min-width:0}\nselect,.row button{border:1px solid var(--border);padding:7px 6px;border-radius:10px;font-size:12px;flex:1;min-height:34px;background:var(--paper)}\n.row h2+button{flex:0 0 auto;padding-inline:12px}\n#tabs{padding:0 17px;gap:20px;border-bottom:1px solid var(--border)}\n#tabs button{height:45px;font-size:13px;color:var(--sub);border-bottom:2px solid transparent;padding-top:2px}\n#tabs [aria-pressed=true]{color:var(--accent);border-color:currentColor}#count,.tag{color:var(--accent);background:var(--tint);font-size:11px;border-radius:6px;padding:1px 6px;font-weight:650}\n#list,#detail,#planner{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;flex:1;padding:0 16px 12px}\n.card{display:flex;width:100%;gap:13px;text-align:left;padding:15px 0;align-items:center;border-bottom:1px solid var(--border);font-weight:400}\n.card:hover h3{color:var(--accent)}.card>div{min-width:0;flex:1}.card h3,.card p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.card p{font-size:12px;color:var(--sub);margin:5px 0}\n.card .photo,.card .sketch{width:84px;height:78px;border-radius:13px;object-fit:cover;background:var(--tint);flex:none}\n.metrics{display:flex;align-items:center;gap:10px;font-size:12px;white-space:nowrap;font-weight:600}.metrics svg{height:14px;width:14px;color:var(--sub);margin-right:3px}\nfooter{font-size:12px;justify-content:space-between;border-top:1px solid var(--border);padding:11px 18px;color:var(--sub)}\n#collapse{top:45px;left:calc(var(--gap) + var(--width));width:24px;height:45px;border-radius:0 12px 12px 0;font-size:22px;transition:left .22s}\n.closed #panel{transform:translateX(-112%)}.closed #collapse{left:0}.closed{--left:20px}#handle{display:none}\n#tools,#nav{position:fixed;right:var(--gap);top:var(--gap);display:flex;gap:8px}#nav{top:86px;flex-direction:column}\n#tools button,#nav button{position:static;min-width:43px;height:43px;border-radius:14px}#nav button{font-size:21px}#tools .primary,.primary{background:var(--accent);color:white;padding:0 16px}#tools button[aria-pressed=true],.row button[aria-pressed=true]{background:var(--tint);color:var(--accent)}\n#tools button:hover,#nav button:hover{filter:brightness(.95)}\n#options{top:75px;right:var(--gap);width:208px;padding:16px}#options label{display:flex;align-items:center;gap:7px;padding:7px 0}\ninput{accent-color:var(--accent)}\n#detail h2{margin:9px 0}#detail p,#planner p,dialog p{margin:10px 0;line-height:1.65}\n#detail a,#inside a{color:var(--accent);text-decoration:underline;text-underline-offset:3px}\n#back{color:var(--accent);font-size:13px}#detail .warning,#planner .warning{background:#fff4d8;color:#814617;padding:10px 12px;border-radius:11px;font-size:13px}\n#detail .scenes{display:flex;gap:6px;overflow-x:auto;margin:12px 0;scrollbar-width:thin;scroll-snap-type:x mandatory}\n.scenes button{flex:none;scroll-snap-align:start}.scenes img{width:196px;height:126px;border-radius:12px;object-fit:cover}.scenes button:only-child img{width:100%;height:156px}\n#detail .meta,#planInfo{margin:12px 0;font-size:13px;line-height:1.8}.meta b{font-weight:650}\n#credits{position:fixed;bottom:7px;left:var(--gap);padding:3px 7px;border-radius:6px;background:#152e34bd;color:#fff;font-size:10px}#credits button{font-weight:400}\n#profile{bottom:var(--floor);left:var(--left);right:var(--gap);padding:13px 19px}\n#stats{gap:clamp(10px,2vw,40px);font-size:12px;color:var(--sub)}#stats strong{font-size:18px;margin-left:5px;color:var(--accent)}\n#plot{height:103px;position:relative;margin-top:8px;cursor:crosshair;touch-action:none}#chart{width:100%;height:100%;overflow:visible}#tip{position:absolute;top:-10px;background:#17372e;color:white;padding:3px 7px;border-radius:7px;font-size:11px;white-space:nowrap;pointer-events:none}\n#legend{bottom:213px;right:var(--gap);font-size:11px;padding:6px 11px}#legend b{display:inline-block;width:9px;height:9px;border-radius:3px;margin:0 2px 0 6px;background:#118369}#legend b:nth-child(2){background:#e4a128}#legend b:nth-child(3){background:#ed651c}#legend b:nth-child(4){background:#be2650}\ndialog{border:0;background:var(--paper);border-radius:20px;padding:22px;color:var(--ink);width:min(590px,92vw);max-height:85dvh}dialog::backdrop{background:#081820a6}#dismiss{position:absolute;right:12px;top:12px;border-radius:50%;background:var(--lite);font-size:20px;width:32px;height:32px}#inside h2{padding-right:36px;margin-bottom:12px}#inside img{width:100%;max-height:55dvh;object-fit:contain;border-radius:12px}#inside .primary{height:39px;border-radius:11px}\n#msg{left:50%;transform:translateX(-50%);top:80px;background:#17332ff2;color:white;padding:10px 18px;max-width:80%;z-index:9}\n.maplibregl-popup-content{color:#17332f;padding:12px 20px 12px 13px;border-radius:12px}.maplibregl-popup-close-button{padding:3px 5px}.pin{width:17px;height:17px;border:3px solid white;border-radius:50%;background:#087661;box-shadow:0 1px 5px #0005}\n.maplibregl-ctrl-bottom-right{bottom:8px;right:8px}.maplibregl-ctrl-scale{border-color:#15342b;line-height:13px}\n@media(prefers-color-scheme:dark){:host{color-scheme:dark;--ink:#f1f6fa;--sub:#a4b4bb;--border:#344042;--paper:#161f23;--lite:#263235;--accent:#51d6b0;--tint:#163c34}#tools .primary,.primary{background:#09765e}}\n@media(max-width:1090px){:host{--gap:12px;--width:315px}.card .photo,.card .sketch{width:70px;height:73px}.card{gap:9px}.metrics{gap:6px}}\n@media(max-width:760px){\n :host{--gap:10px;--sheet:clamp(215px,37dvh,350px);--floor:calc(var(--sheet) + 20px)}\n #panel{left:10px;right:10px;top:auto;bottom:10px;width:auto;height:var(--sheet);border-radius:21px;padding-top:15px;transition:height .24s}\n #panel header{padding:0 15px 5px}h1{font-size:16px}header>svg{width:26px}nav{margin-bottom:8px}nav a{line-height:30px}\n #handle{display:block;position:absolute;width:100%;height:19px;top:0}#handle:after{content:\"\";display:block;background:var(--border);margin:auto;border-radius:10px;width:52px;height:5px}\n #tools button,#nav button{min-width:38px;height:38px;border-radius:12px}#tools{gap:6px}#tools .primary{padding:0 12px;font-size:13px}\n #nav{top:60px;gap:5px}#options{top:54px;z-index:4}#collapse{display:none}\n #search{padding:7px 10px}#q{font-size:16px}#filters .row{display:none}#tabs button{height:35px}footer{display:none}\n .expanded #panel{height:78dvh}.expanded #filters .row,.expanded footer{display:flex}\n #profile{left:10px;right:10px;padding:8px 12px}\n #plot{height:65px;margin-top:4px}#stats{justify-content:space-between;gap:2px;font-size:10px}#stats strong{display:block;font-size:14px;margin:0}#legend{bottom:calc(var(--floor) + 125px)}\n .viewing:not(.expanded) #panel header,.viewing:not(.expanded) #panel nav{display:none}\n .viewing{--sheet:clamp(140px,24dvh,225px);--floor:calc(var(--sheet) + 20px)}\n .expanded #profile,.expanded #legend{display:none}\n #credits{left:9px;bottom:var(--floor);font-size:9px}.viewing #credits{bottom:calc(var(--floor) + 122px)}.expanded #credits,.maplibregl-ctrl-bottom-right{display:none}\n #detail h2{font-size:16px;margin:4px 0}#planner .row{margin-top:4px}\n .scenes img{height:88px;width:145px}#detail .scenes{margin:6px 0}\n #panel:before{content:\"\";position:absolute;top:7px;left:calc(50% - 25px);pointer-events:none}\n}\n@media(max-height:560px){#nav{gap:4px}#nav button{height:32px}#profile{padding:6px 10px}#plot{height:48px}#panel header{padding-block:4px}}\n@media(prefers-reduced-motion:reduce){*{transition:none!important}}\n#search svg{width:18px;height:18px;flex:none}\n#detail .scenes button:only-child{width:100%}\n#panel .metrics svg{width:15px;height:15px}\n#map .maplibregl-ctrl-scale{background:#ffffffba;border-radius:3px;padding:1px 5px}\n#nav{pointer-events:auto}\n#options{z-index:5}\n#legend{pointer-events:none}\n#tools{z-index:3}\n@media(max-width:760px){#panel{z-index:2}.expanded #panel{z-index:4}#options{z-index:6}#panel header h1{font-size:16px}#handle{touch-action:none}#credits{z-index:1}#profile{z-index:1}.viewing #panel:not([hidden]){min-height:136px}.viewing #credits{bottom:auto;top:9px;left:8px;font-size:9px;max-width:95px}.viewing #credits button{font-size:9px}}\n@media(max-height:570px) and (max-width:760px){#panel{height:165px}#panel header{display:none}#panel nav{margin-bottom:4px}#nav{top:55px}.expanded #panel{height:80dvh}.expanded #panel header{display:flex}#profile{bottom:183px}#legend{bottom:278px}}\n\n#imageryCredit{position:fixed;top:calc(var(--gap) + 48px);right:calc(var(--gap) + 48px);background:#152e34c7;color:white;font-size:10px;padding:3px 7px;border-radius:6px;pointer-events:none}\nnav a{gap:4px;white-space:nowrap}\n@media(max-width:760px){#imageryCredit{top:55px;right:56px;font-size:9px}.viewing #credits{top:78px;max-width:120px}nav a svg{display:none}}\n@media(max-width:370px){#tools button{min-width:35px}#tools .primary{padding:0 8px}}\n\n#imageryCredit{pointer-events:auto;text-align:right}#imageryCredit img{vertical-align:middle}#imageryCredit a{color:white} @media(max-width:760px){.viewing #credits{top:97px}}\n#walkBody{background:none}.box,#collapse,dialog,#msg{pointer-events:auto}\n    #options{top:76px;right:78px;max-height:calc(100dvh - 100px);overflow:auto;z-index:7}\n    #options a,#locate{display:block;padding:9px 0;font-size:13px;color:var(--accent)}\n    nav select{border:0;background:var(--paper);font-weight:600;text-align:center;width:30%;font-size:14px}\n    nav a{font-size:14px}#panel header{gap:5px}\n    @media(max-width:760px){#options{top:60px;right:56px}#panel{padding-top:17px}.viewing:not(.expanded) #panel nav{display:flex}.viewing:not(.expanded) #panel header{display:none}}\n    @media(max-width:760px) and (min-height:640px){.viewing{--sheet:clamp(218px,30dvh,270px)}#planner p{margin:5px 0;font-size:13px}}\n    @media(max-width:760px){.peek #panel{height:61px!important;min-height:0!important}.peek #panel header,.peek #profile,.peek #legend{display:none}}\n    @media(min-width:761px) and (max-width:940px){:host{--width:295px}}\n    #regions.citySport{--bar:#eff2f6;--tile:#fff;--fg:#1c2a3d;--secondary:#58667b;--line:#10233618;--active:#1764d9;position:relative;border:0;min-height:0;display:flex;align-items:stretch;gap:10px;margin:2px 16px 13px;padding:0;background:none;overflow:visible;z-index:5;font-size:14px;color:var(--fg);height:40px;flex:none;box-sizing:border-box}\n#regions.citySport:has(#walk){--active:#007762}\n#regions.citySport :is(button,a){box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:6px;font-size:14px;line-height:1.2;font-weight:600;margin:0;text-decoration:none;color:var(--secondary);cursor:pointer;background:none;padding:0;border:0;box-shadow:none;white-space:nowrap;border-radius:9px;transition:background-color .16s,color .16s}\n#regions.citySport svg{display:block;width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}\n#regions.citySport #cityMenu{width:33%;color:var(--fg);border:1px solid var(--line);border-radius:12px;background:var(--tile);gap:5px}\n#regions.citySport #cityMenu svg:last-child{width:14px;color:var(--secondary);transition:transform .16s}\n#regions.citySport #cityMenu[aria-expanded=true] svg:last-child{transform:rotate(180deg)}\n#regions.citySport .sports{display:flex;flex:1;gap:3px;padding:3px;background:var(--bar);border-radius:12px;box-shadow:inset 0 0 0 1px var(--line)}\n#regions.citySport .sports a{flex:1}\n#regions.citySport .sports a[aria-current]{background:var(--tile);color:var(--active);box-shadow:0 1px 4px #0816251f}\n#regions.citySport #cities{position:absolute;left:0;top:calc(100% + 6px);min-width:182px;padding:5px;background:var(--tile);border:1px solid var(--line);border-radius:14px;box-shadow:0 8px 22px #08142130;pointer-events:auto}\n#regions.citySport #cities[hidden]{display:none!important}\n#regions.citySport #cities a{justify-content:start;gap:9px;padding:0 10px;height:41px;color:var(--fg)}\n#regions.citySport #cities small{color:var(--secondary);font-size:11px;font-weight:500}\n#regions.citySport #cities a[aria-current]::after{content:'✓';margin-left:auto;color:var(--active)}\n#regions.citySport #cities a:is(:hover,[aria-current]),#regions.citySport #cityMenu:hover{background:var(--bar)}\n#regions.citySport :is(a,button):focus-visible{outline:2px solid var(--active);outline-offset:1px}\n@media(prefers-color-scheme:dark){#regions.citySport{--bar:#10161f;--tile:#28313f;--fg:#f2f6fc;--secondary:#afbdcc;--line:#ffffff17;--active:#7ebaff}#regions.citySport:has(#walk){--active:#57dfbd}}\n@media(max-width:760px){#regions.citySport{margin:0 13px 9px;height:37px;gap:7px}}\n@media(max-width:350px){#regions.citySport :is(button,a){font-size:12px;gap:3px}}\n\n\n</style><div id=\"walkBody\"><div id=\"options\" hidden class=\"box\">\n<strong>地图显示</strong><label><input id=\"unverified\" type=\"checkbox\">待核实步道 · 虚线（<span id=\"candidateCount\"></span>）</label>\n<label><input id=\"pics\" type=\"checkbox\" checked>实景照片</label>\n<label><input id=\"summits\" type=\"checkbox\" checked>山峰与海拔</label>\n<label><input id=\"supply\" type=\"checkbox\" checked>补给与厕所</label>\n<label><input id=\"stops\" type=\"checkbox\" checked>交通站点</label>\n<label><input id=\"slopes\" type=\"checkbox\">按坡度着色</label>\n<small>补给与交通在放大后显示。坡度按绝对值估算。</small><button id=\"locate\">我的位置</button><a href=\"hike/?offline=1\">离线地图 ↗</a>\n</div>\n<aside id=\"panel\" class=\"box\">\n<button id=\"handle\" aria-label=\"展开或折叠面板\"></button>\n<header><svg width=\"31\" height=\"28\" viewBox=\"0 0 48 40\"><path d=\"M2 33 20 4l8 13 5-8 14 24H34l-7-11L20 33Z\" fill=\"var(--accent)\"/><path d=\"m10 33 10-16 4 6-6 10\" fill=\"white\"/><path d=\"M25 33l4-6 4 6\" fill=\"#50c7a9\"/></svg><h1>Rick的户外地图</h1><button id=\"info\" aria-label=\"说明与数据来源\"><i data-icon=\"info\"></i></button></header>\n<nav id=\"regions\" class=\"citySport\" aria-label=\"地区和运动\">\n <button id=\"cityMenu\" type=\"button\" aria-expanded=\"false\" aria-controls=\"cities\" aria-label=\"选择地区，当前北京\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0\"/></svg>北京<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 9l6 6 6-6\"/></svg></button>\n <div id=\"cities\" hidden>\n <a href=\"./?sport=hike\" aria-current=\"true\">北京<small>骑行 · 徒步</small></a>\n <a href=\"hk/\" >香港<small>徒步</small></a>\n </div>\n <div class=\"sports\"><a id=\"bike\" href=\"./\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l4-8 4 8H5l4-8h7m-2-3h2l3 11M7 6h3\"/></svg>骑行</a><a id=\"walk\" href=\"?sport=hike\" aria-current=\"page\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M14 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0 M8 21l3-8 1-6 4 4h3M11 13l4 3v5M8 8l-2 5M19 9v12\"/></svg><span>徒步</span></a></div>\n </nav>\n<section id=\"browse\">\n<div id=\"filters\"><label id=\"search\"><i data-icon=\"search\"></i><input id=\"q\" type=\"search\" placeholder=\"搜索山径、山峰、地名\" aria-label=\"搜索山径、山峰、地名\"></label>\n<div class=\"row\"><select id=\"group\" aria-label=\"远足径\"><option value=\"\">精选步道</option></select><select id=\"length\" aria-label=\"距离\"><option value=\"\">全部距离</option><option value=\"short\">5 km 以内</option><option value=\"mid\">5–10 km</option><option value=\"far\">超过 10 km</option></select>\n<select id=\"order\" aria-label=\"排序\"><option value=\"\">推荐顺序</option><option value=\"km\">距离最短</option><option value=\"up\">爬升最少</option><option value=\"id\">按编号</option></select></div></div>\n<div id=\"tabs\"><button id=\"routesTab\" aria-pressed=\"true\">探索路线 <b id=\"count\"></b></button><button id=\"photosTab\" aria-pressed=\"false\">实景相册</button></div>\n<div id=\"list\">正在读取山径…</div></section>\n<section id=\"detail\" hidden></section>\n<section id=\"planner\" hidden>\n<div class=\"row\"><h2>徒步规划</h2><button id=\"finish\">结束规划</button></div>\n<p id=\"hint\" role=\"status\">点击地图选择起点，沿步行路网自动连接。</p>\n<div class=\"row\"><button id=\"undo\">撤销</button><button id=\"reset\">清空</button><button id=\"exit\">找附近车站</button></div>\n<div class=\"row\"><button id=\"saveLine\">导出 GPX</button><button id=\"lineFit\">查看全线</button></div>\n<div id=\"planInfo\"></div>\n<p class=\"muted\">路线仅供参考，遵守防火封山规定，雨后勿涉水，留意封路和现场指示。路网可能包含陡坡与阶梯。交通接驳只按地图路径估算，不代表当前开放或有车。请核对现场标识及班次。</p>\n</section>\n<footer><a href=\"https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202611/t20261103_4930070.html\" target=\"_blank\" rel=\"noopener\">防火提示 ↗</a><a href=\"https://yllhj.beijing.gov.cn/\" target=\"_blank\" rel=\"noopener\">园林绿化局 ↗</a><a href=\"https://www.weather.com.cn/weather/101010100.shtml\" target=\"_blank\" rel=\"noopener\">天气 ↗</a></footer>\n</aside>\n<button id=\"collapse\" title=\"切换路线列表\" aria-label=\"切换路线列表\">‹</button>\n<div id=\"profile\" class=\"box\" hidden><div id=\"stats\"></div><div id=\"plot\"><svg id=\"chart\" preserveAspectRatio=\"none\"></svg><span id=\"tip\" hidden></span></div></div>\n<div id=\"legend\" hidden>坡度 <b></b>0–8% <b></b>8–16% <b></b>16–25% <b></b>≥25%</div>\n<div role=\"status\" id=\"msg\" hidden></div>\n<dialog id=\"modal\"><button id=\"dismiss\" aria-label=\"关闭\">×</button><div id=\"inside\"></div></dialog></div>"
 const outer=id=>document.getElementById(id)
 const $=id=>id==='plan'?outer('walkPlan'):root.getElementById(id)
 const body=$('walkBody'),small=mobile,bj=true,lonKm=85,latKm=111.1
 document.body.append(ink,host)
 let enabled=false,task=0,gps=null,strokes=[],marks=[],segments=[],hits=[]
 const ctx=ink.getContext('2d'),nearby=new Map()
 const xy=p=>[(p[0]-116.5)*85,(40.31-p[1])*111.1]
 function schedule(){if(enabled&&!task)task=requestAnimationFrame(paintWalk)}
 function set(kind,data){if(kind==='chosen')strokes=data;if(kind==='pins')marks=data;schedule()}
 // Native lazy images may prefetch several screenfuls in a nested scroller.
 const images=new IntersectionObserver(entries=>{
  for(const e of entries)if(enabled&&e.isIntersecting&&e.target.dataset.src){
   const img=e.target
   images.unobserve(img);img.src=img.dataset.src;delete img.dataset.src
  }
 },{rootMargin:'60px'})
 function watchImages(){
  images.disconnect()
  if(enabled)for(const img of root.querySelectorAll('img[data-src]'))images.observe(img)
 }
 function tracks(){schedule();queueMicrotask(watchImages)}
 function updateLink(){
  if(enabled)history.replaceState(null,'',location.pathname+'?sport=hike'+(current?'&trail='+encodeURIComponent(current.id):''))
 }
 function homeWalk(){cancelZoom();overview();draw();schedule()}
 function fit(points){
  if(!enabled||!points.length)return
  cancelZoom();finishMotion();dims()
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  for(const p of points){
   const [x,y]=xy(p)
   x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
  }
  cx=(x0+x1)/2;cy=(y0+y1)/2;angle=0
  if(pitch>.82)setTilt(.79)
  z0=alt(cx,cy)*exag()
  const top=small()?85:100,left=small()?25:body.classList.contains('closed')?55:$('panel').getBoundingClientRect().right+38
  const bottom=(!$('profile').hidden?$('profile'):small()?$('panel'):null)?.getBoundingClientRect().top||H-38
  const w=Math.max(80,W-left-80),h=Math.max(78,bottom-top-28)
  zoom=clamp(Math.min(w/(x1-x0||.01),h/(y1-y0||.01)),overviewZoom(),700)
  moveBy(ox-left-w/2,(oy-top-h/2))
  limitCamera();projection();draw();schedule()
 }
 function toScreen(p){
  const [x,y]=xy(p)
  return project(x,y,pitch?alt(x,y):0)
 }
 function toGPS(x,y){
  // Intersect the camera ray with the same terrain sampled by the cycling renderer.
  const u=(x-ox)/zoom,v=(y-oy)/zoom,c=Math.cos(pitch),s=Math.sin(pitch)
  let a=cx,b=cy
  for(let n=0;n<(pitch?8:1);n++){
   const z=pitch?alt(a,b)*exag()-z0:0
   const k=focal?eye:1e10
   const f=(v*(1-z*c/k)+z*s)/Math.max(.035,c+v*s/k)
   const side=u*(1-(f*s+z*c)/k)
   a=cx+side*Math.cos(angle)-f*Math.sin(angle)
   b=cy+side*Math.sin(angle)+f*Math.cos(angle)
  }
  return [116.5+a/85,40.31-b/111.1]
 }
 function paintPath(points,color,w,dashed,id){
  const path=new Path2D()
  let last
  for(const p of points){
   const q=toScreen(p)
   if(!last){path.moveTo(...q);last=q;continue}
   if(Math.abs(q[0]-last[0])+Math.abs(q[1]-last[1])<1.4&&p!==points.at(-1))continue
   path.lineTo(...q)
   if(id)segments.push([last,q,id])
   last=q
  }
  if(dashed)ctx.setLineDash([8,5])
  ctx.lineWidth=w+2.6;ctx.strokeStyle='#fff';ctx.stroke(path)
  ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke(path)
  if(dashed)ctx.setLineDash([])
 }
 function badge(point,label,color,action,force=false){
  const [x,y]=toScreen(point)
  if(x<0||y<0||x>W||y>H||!force&&(y<90||x>W-62&&y<360))return
  const w=label?ctx.measureText(label).width+14:12,h=label?22:12
  const t=y-(label?15:0)
  if(!force&&(x<w/2+4||x+w/2>W-(y<355?60:4)))return
  if(!force&&hits.some(([a,b,k])=>Math.abs(x-a)<(w+k)/2+4&&Math.abs(t-b)<25))return
  ctx.beginPath();ctx.roundRect(x-w/2,t-h/2,w,h,7)
  ctx.fillStyle=label?'#ffffffef':color;ctx.fill()
  ctx.lineWidth=label?1:2.5;ctx.strokeStyle=label?'#172c3d33':'#fff';ctx.stroke()
  if(label){ctx.fillStyle=color;ctx.fillText(label,x,t+.5)}
  if(action)hits.push([x,t,w,action])
 }
 let waitNear
 function localPoints(){
  clearTimeout(waitNear)
  if(zoom<30||!['stops','summits','supply'].some(id=>$(id).checked))return
  const xs=[],ys=[]
  for(const x of [0,W])for(const y of [0,H]){const p=toGPS(x,y);xs.push(p[0]*5);ys.push(p[1]*5)}
  const keys=[]
  for(const key of available){
   const [x,y]=key.split('-').map(Number)
   if(x<=Math.max(...xs)&&x+1>=Math.min(...xs)&&y<=Math.max(...ys)&&y+1>=Math.min(...ys))keys.push(key)
  }
  waitNear=setTimeout(()=>{
   if(!enabled)return
   for(const k of keys)if(!nearby.has(k)){
    nearby.set(k,[])
    get('nearby/'+k+'.json').then(rows=>{nearby.set(k,rows);schedule()}).catch(()=>nearby.delete(k))
   }
  },260)
  for(const k of keys)for(const p of nearby.get(k)||[]){
   const [, ,kind,name,h]=p,peak=kind==='peak',station=kind==='bus'||kind==='rail'
   if(!$(peak?'summits':station?'stops':'supply').checked||(!peak&&zoom<(station?160:260)))continue
   if(!peak&&(!name&&station||hits.length>(small()?18:55)))continue
   if(!peak&&!station){
    const [x,y]=toScreen(p)
    if(hits.some(([a,b])=>Math.abs(x-a)<85&&Math.abs(y-b)<70))continue
   }
   const title=(name||titles[kind])+(h?' '+h+'m':'')
   badge(p,peak?'▲ '+title:station?(kind==='rail'?'轨道':'公交')+' · '+title:titles[kind],peak?'#89521d':station?'#1f579e':'#067260',()=>message(titles[kind]+' · '+title))
  }
 }
 function paintWalk(){
  task=0
  if(!enabled)return
  const scale=Math.min(devicePixelRatio,small()?1.5:2)
  if(ink.width!==Math.round(W*scale)||ink.height!==Math.round(H*scale)){ink.width=Math.round(W*scale);ink.height=Math.round(H*scale)}
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,W,H)
  ctx.lineJoin=ctx.lineCap='round';ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
  segments=[];hits=[]
  const list=planning?[]:shown.filter(t=>{
   if(t===current)return false
   if(!t.box){
    let l=Infinity,r=-Infinity,u=Infinity,b=-Infinity
    for(const p of t.coords){const [x,y]=xy(p);l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);b=Math.max(b,y)}
    t.box=[l,r,u,b]
   }
   const [l,r,u,b]=t.box,radius=Math.hypot(W,H)/zoom/Math.max(.2,Math.cos(pitch))+4
   return focal||l<=cx+radius&&r>=cx-radius&&u<=cy+radius&&b>=cy-radius
  })
  ctx.globalAlpha=current ? .22 : .96
  for(const t of list)paintPath(t.coords,tone(t),3,!!t.candidate,t)
  ctx.globalAlpha=1
  for(const f of strokes)paintPath(f.geometry.coordinates,f.properties.color,4.6,!!current?.candidate)
  for(const f of marks)badge(f.geometry.coordinates,'',f.properties.color,null,true)
  if(gps)badge(gps,'我的位置','#1970e7',()=>message('设备定位'))
  if(hoverPin)badge(hoverPin,'','#147aef',null,true)
  if(!current)for(const t of list){
   const p=t.coords[t.coords.length>>1]
   badge(p,zoom<9?t.name.split(/[ ·（]/)[0].slice(0,6):t.name,tone(t),()=>choose(t))
  }
  if($('pics').checked&&zoom>15&&!planning)for(const p of current?current.photos.map(a=>a.p):photos)badge([p.lng,p.lat],'▣ 实景','#096056',()=>picture(p.id))
  localPoints()
 }
 function click(x,y){
  $('options').hidden=true
  if(planning)return addPoint(toGPS(x,y))
  for(const [a,b,w,fn] of hits)if(Math.abs(x-a)<w/2+3&&Math.abs(y-b)<13)return fn()
  let best=small()?17:11,r
  for(const [[a,b],[c,d],item] of segments){
   const u=c-a,v=d-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v||1),0,1)
   const gap=Math.hypot(x-a-u*t,y-b-v*t)
   if(gap<best){best=gap;r=item}
  }
  if(r)choose(r)
 }
 const icons={info:'M12 11v5m0-9v.1 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',hike:'M14 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0 M8 21l3-8 1-6 4 4h3M11 13l4 3v5M8 8l-2 5M19 9v12',bike:'M9 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M23 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0M5 16l4-8 4 8H5l4-8h7m-2-3h2l3 11M7 6h3',route:'M7 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0H18a3 3 0 1 0 0-6H6a3 3 0 1 1 0-6h11m5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',layers:'m2 7 10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',download:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',locate:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v4M2 12h4M18 12h4M12 18v4m2-10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 12h8M12 8v8',up:'m2 19 6-10 3 5 5-10 6 15z',time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2'}
function icon(k){return '<svg fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'}
root.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url,t)=>'<a rel="noopener" target="_blank" href="'+esc(url)+'">'+esc(t)+' ↗</a>'
let timer
function message(t){$('msg').textContent=t;$('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,3700)}
function modal(t){$('inside').innerHTML=t;$('modal').showModal()}
$('dismiss').onclick=()=>$('modal').close()
$('modal').onclick=e=>{if(e.target===$('modal'))$('modal').close()}
const get=async n=>{const r=await fetch('hike/'+n);if(!r.ok)throw Error('加载失败 '+n);return r.json()}
const C={x:'#b3443e',m:'#1468b0',l:'#bc5724',h:'#007757',w:'#7950aa'}
const d=(a,b)=>Math.hypot((a[0]-b[0])*lonKm,(a[1]-b[1])*latKm)
const fmt=t=>Math.floor(Math.ceil(t)/60)+'时'+String(Math.ceil(t)%60).padStart(2,'0')+'分'
const bounds=bj?[115.38,39.4,117.57,41.085]:[113.79,22.13,114.51,22.57],extent=bj?[[115.52,39.58],[117.4,41.03]]:[[113.833,22.184],[114.43,22.545]]

const pt=(coordinates,properties={})=>({type:'Feature',geometry:{type:'Point',coordinates},properties})
const line=(coordinates,properties={})=>({type:'Feature',geometry:{type:'LineString',coordinates},properties})

let trails=[],photos=[],poi=[],shown=[],current=null,planning=false,album=false,active=null,hoverPin
const relation=r=>r.id[0],tone=r=>r.candidate?'#a3551c':C[relation(r)]||'#116e65'

$('collapse').onclick=()=>{$('collapse').textContent=body.classList.toggle('closed')?'›':'‹'}

let touch
$('handle').ontouchstart=e=>touch=e.touches[0].clientY

function inside([x,y]){return x>=bounds[0]&&x<=bounds[2]&&y>=bounds[1]&&y<=bounds[3]}

// The catalogue ships with point heights. Planning only needs the local
// Terrarium cells touched by the new leg, never a second whole-city grid.
const cells=new Map()
function demAt([x,y]){
 const u=(180+x)/360*2048,v=(1-Math.asinh(Math.tan(y*Math.PI/180))/Math.PI)*1024
 return [Math.floor(u)+'-'+Math.floor(v),u%1*512-.5,v%1*512-.5]
}
 async function read(key){
  const im=new Image();im.src='hike/land/11-'+key+'.png';await im.decode()
  const can=document.createElement('canvas');can.width=can.height=512
  const ctx=can.getContext('2d');ctx.drawImage(im,0,0)
  const raw=ctx.getImageData(0,0,512,512).data,ground=new Float32Array(512*512)
  for(let i=0;i<ground.length;i++)ground[i]=raw[4*i]*256+raw[4*i+1]+raw[4*i+2]/256-32768
  return ground
 }
function readCell(key){
 if(!cells.has(key)){
  if(cells.size>=15)cells.delete(cells.keys().next().value)
  cells.set(key,read(key).catch(()=>{cells.delete(key);throw Error('沿线高程暂未加载，请重试')}))
 }
 return cells.get(key)
}
async function groundForLeg(line){
 const refs=line.map(demAt),local=new Map()
 const pending=[...new Set(refs.map(a=>a[0]))]
 async function fetchNext(){
  while(pending.length){
   const key=pending.pop()
   local.set(key,await readCell(key))
  }
 }
 await Promise.all(Array.from({length:Math.min(pending.length,4)},fetchNext))
 return line.map((p,i)=>{
  const [key,x,y]=refs[i],t=local.get(key),u=Math.max(0,Math.min(510.999,x)),v=Math.max(0,Math.min(510.999,y)),k=Math.floor(v)*512+Math.floor(u),a=u%1,b=v%1
  return [p[0],p[1],((1-a)*t[k]+a*t[k+1])*(1-b)+((1-a)*t[k+512]+a*t[k+513])*b]
 })
}



function measure(r){
 let km=0
 r.track=r.coords.map((p,i)=>{if(i)km+=d(p,r.coords[i-1]);return [...p.slice(0,2),p[2],km]})
 Object.assign(r,grades([r.track]),{km})
 r.mins=km*15+r.up*.10+r.down*.025
 return r
}
function near(r){
 let west=180,east=-180,south=90,north=-90
 for(const [x,y] of r.track){west=Math.min(west,x);east=Math.max(east,x);south=Math.min(south,y);north=Math.max(north,y)}
 const limit=bj?1:.65
 return photos.filter(p=>p.lng>=west-.012&&p.lng<=east+.012&&p.lat>=south-.01&&p.lat<=north+.01).map(p=>{
  let gap=Infinity,km=0
  for(const c of r.track){const n=((c[0]-p.lng)*lonKm)**2+((c[1]-p.lat)*latKm)**2;if(n<gap){gap=n;km=c[3]}}
  return {p,gap:Math.sqrt(gap),km}
 }).filter(o=>o.gap<=limit).sort((a,b)=>a.km-b.km)
}
function sunset(){
 const now=new Date(Date.now()+28800000),deg=Math.PI/180
 const N=Math.floor((now-Date.UTC(now.getUTCFullYear(),0,1))/86400000)+1
 const g=2*Math.PI/365*(N-1)
 const e=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g))
 const de=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g)
 const phi=(bj?39.9:22.32)*deg
 const H=Math.acos(Math.cos(90.833*deg)/Math.cos(phi)/Math.cos(de)-Math.tan(phi)*Math.tan(de))/deg
 return [Math.round(720+480-4*((bj?116.4:114.17)-H)-e),now.getUTCHours()*60+now.getUTCMinutes()]
}
function estimate(r){
 const [s,n]=sunset(),time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
 const late=s-n-r.mins<60
 return '<div class="meta">预计步行 <b>'+fmt(r.mins)+'</b>　今日日落约 <b>'+time(s)+'</b><br>'+(late?'<p class="warning">'+(n>=s?'北京今天的日落时间已过。':'现在出发，预计结束时距日落不足一小时或已日落。')+'</p>':'')+'<small>按北京时间估算，未计休息。山谷可能更早变暗。</small></div>'
}
const titles={water:'饮水',toilet:'厕所',shop:'便利店',rail:'轨道交通',bus:'巴士',peak:'山峰'}
const compact=s=>String(s||'').toLowerCase().replace(/[·\s，、.。-]/g,'').replace(/[徑龍嶼灣獅鳳衛麥島東馬門貢嶺鄉頭圍臺風]/g,c=>'径龙屿湾狮凤卫麦岛东马门贡岭乡头围台风'['徑龍嶼灣獅鳳衛麥島東馬門貢嶺鄉頭圍臺風'.indexOf(c)])
const featured={h8:53899910,m2:59541986,l2:37703586}
function sketch(r){
 const x=r.coords.map(c=>c[0]*lonKm),y=r.coords.map(c=>-c[1]*111)
 const w=Math.max(...x)-Math.min(...x),h=Math.max(...y)-Math.min(...y),s=60/Math.max(w,h)
 const a=42-(Math.min(...x)+w/2)*s,b=39-(Math.min(...y)+h/2)*s
 const pts=x.map((v,i)=>i%3?'':(v*s+a).toFixed(1)+','+(y[i]*s+b).toFixed(1)).join(' ')
 return '<svg class="sketch" viewBox="0 0 84 78"><polyline fill="none" stroke="'+tone(r)+'" stroke-linejoin="round" stroke-width="2" points="'+pts+'"/></svg>'
}
function thumbnail(p){return '<img loading="lazy" decoding="async" class="photo" data-src="hike/thumb/'+esc(p.id)+'.webp" alt="'+esc(p.name)+'">'}

const fieldNotes={
  b1:['https://www.xiaohongshu.com/explore/6b1e7d84000000001300b24f','小红书 · 北线路况反馈'],
  b5:['https://www.2bulu.com/community/gotohuatinfo.htm?id=75900200','两步路 · 灵光寺实拍'],
  b3:['https://2bulu.com/community/gotohuatinfo.htm?id=75909056&type=','两步路 · 鬼笑石游记'],
  b8:['https://www.2bulu.com/community/gotohuatinfo.htm?id=Bd7va0oCAVgMK68um8h2GQ%3D%3D','两步路 · 奥森穿越'],
  b16:['https://www.xiaohongshu.com/explore/6b05b0e2000000002303f4f8','小红书 · 冬季步道合集'],
  b28:['https://www.2bulu.com/community/gotohuatinfo.htm?id=hNQ0TI98UMce%2FMyYoZ7C4Q%3D%3D','两步路 · 首钢园实走'],
  b32:['https://www.xiaohongshu.com/explore/692d5082000000001e009627','小红书 · 雍王府登山口'],
  b33:['https://www.xiaohongshu.com/explore/6b05b0e2000000002303f4f8','小红书 · 金海湖北山'],
  b35:['https://www.xiaohongshu.com/explore/6b05b0e2000000002303f4f8','小红书 · 万桑古道周边'],
  h8:['https://www.2bulu.com/community/gotohuatinfo.htm?id=76067731','两步路 · 鹤咀与龙脊'],
  m2:['https://www.2bulu.com/community/gotohuatinfo.htm?id=PqG%2BbL%2Bla81fQeRcgsV2Yw%3D%3D','两步路 · 西贡东湾']
 }

function sources(t){
 const urls=[t.url,fieldNotes[t.id]?.[0]||'']
 const tags=[]
 if(bj&&/^b[0-9]+$/.test(t.id)&&Number(t.id.slice(1))>=13&&Number(t.id.slice(1))<=41)tags.push('本轮新增')
 if(urls.some(v=>v.includes('2bulu.com/')))tags.push('两步路')
 if(urls.some(v=>v.includes('xiaohongshu.com/')))tags.push('小红书')
 return tags
}
function render(){
 const q=$('q').value.trim().split(/\s+/).map(compact),group=$('group').value,len=$('length').value,order=$('order').value
 shown=trails.filter(r=>(!r.candidate||group||q.some(Boolean)||$('unverified')?.checked)&&q.every(w=>r.words.includes(w))&&(!group||r.group===group||r.sources.includes(group))&&(!len||(len==='short'?r.km<=5:len==='mid'?r.km>5&&r.km<=10:r.km>10)))
 if(order)shown.sort((a,b)=>order==='id'?a.id.localeCompare(b.id,'en',{numeric:true}):a[order]-b[order])
 $('count').textContent=shown.length
 const scenes=photos.filter(p=>q.every(w=>compact(p.name+p.originalTitle).includes(w)||shown.some(r=>r.photos.some(k=>k.p===p)))&&(!group&&!len||shown.some(r=>r.photos.some(k=>k.p===p))))
 $('list').innerHTML=album?scenes.map(p=>'<button class="card" data-pic="'+p.id+'">'+thumbnail(p)+'<div><h3>'+esc(p.name)+'</h3><p>'+esc(p.author)+'</p><small>'+esc(p.license)+'</small></div></button>').join(''):shown.map(r=>{
  const pic=r.photos.find(o=>o.p.id===featured[r.id])||r.photos[0]
  return '<button class="card" data-id="'+r.id+'">'+(pic?thumbnail(pic.p):sketch(r))+'<div><h3>'+esc(bj||r.id[0]==='x'?r.name:r.name.split(' · ').at(-1))+'</h3><p><span class="tag">'+esc(r.group)+(bj||r.id.startsWith('x')?'':' '+Number(r.id.slice(1)))+'</span>　'+esc(r.start)+' → '+esc(r.end)+'</p><div class="metrics"><span>'+icon('route')+r.km.toFixed(1)+' km</span><span>'+icon('up')+Math.round(r.up)+' m</span><span>'+icon('time')+fmt(r.mins)+'</span></div></div></button>'
 }).join('')
 if(!$('list').innerHTML)$('list').innerHTML='<p class="muted" style="padding:22px 0">没有匹配的结果，试试其他地名或筛选条件。</p>'
 $('list').scrollTop=0
 tracks()
}
function picture(id){
 const p=photos.find(o=>String(o.id)===String(id))
 if(!p)return
 const obj=current?.photos.find(a=>a.p===p)
 modal('<h2>'+esc(p.name)+'</h2><img src="'+esc(p.src)+'" alt="'+esc(p.name)+'"><p>'+link(p.url,p.originalTitle||p.name)+' · '+esc(p.author)+' · '+link(p.licenseUrl,p.license)+'</p><p class="muted">Wikimedia Commons 标注'+esc(p.locationType)+'，位置可能有偏差。请沿正式山径行走。'+(obj?'距轨迹约 '+Math.round(obj.gap*1000)+' 米，最近点里程 '+obj.km.toFixed(1)+' km。':'')+'</p><button class="primary" id="see">在地图上查看</button>')
 $('see').onclick=()=>{$('modal').close();body.classList.remove('expanded');$('pics').checked=true;fit([[p.lng,p.lat]])}
}
$('panel').onclick=e=>{
 const b=e.target.closest('[data-id],[data-pic]')
 if(b)b.dataset.id?choose(trails.find(r=>r.id===b.dataset.id)):picture(b.dataset.pic)
}
for(const key of ['q','group','length','order'])$(key).oninput=()=>{if(trails.length){if(key==='group'&&bj)$('unverified').checked=$('group').value==='待核实步道';render()}}
$('q').onfocus=()=>{if(small())body.classList.add('expanded')}
for(const key of ['photosTab','routesTab'])$(key).onclick=()=>{
 album=key==='photosTab'
 $('photosTab').setAttribute('aria-pressed',album);$('routesTab').setAttribute('aria-pressed',!album)
 if(small())body.classList.add('expanded')
 render()
}
function drawLine(r){
 let paths=[]
 const c=r&&r.id?tone(r):'#056e57'
 $('legend').hidden=!r||!$('slopes').checked
 if(r&&!$('legend').hidden){
  const a=r.plotted
  let j=0,seg
  for(let i=1;i<r.track.length;i++){
   while(j<a.length-1&&a[j][0]<r.track[i][3])j++
   const lo=a[Math.max(0,j-3)],hi=a[Math.min(a.length-1,j+3)],s=Math.abs(hi[1]-lo[1])/Math.max(1,1000*(hi[0]-lo[0]))
   const color=s>=.25?'#be2650':s>=.16?'#ed651c':s>=.08?'#e4a128':'#118369'
   if(!seg||seg.properties.color!==color){seg=line([r.coords[i-1]],{color});paths.push(seg)}
   seg.geometry.coordinates.push(r.coords[i])
  }
 }else if(r)paths=[line(r.coords,{color:c})]
 set('chosen',paths)
 const pins=r?[r.coords[0],r.coords.at(-1)]:[]
 set('pins',pins.map((p,i)=>pt(p,{color:i?'#dc4935':'#098365'})))
}
function chart(){
 const r=active
 if(!r||!r.km)return
 const W=$('plot').clientWidth,H=$('plot').clientHeight
 if(!W||!H)return
 const hi=Math.ceil((r.peak+12)/50)*50,low=Math.max(0,Math.floor((r.low-15)/50)*50)
 const points=r.plotted.map(([k,h])=>(34+(W-40)*k/r.km).toFixed(1)+','+(H-17-(H-25)*(h-low)/(hi-low)).toFixed(1)).join(' ')
 let label=''
 for(let i=0;i<=2;i++){
  const y=8+(H-25)*i/2
  label+='<path d="M34 '+y+'H'+(W-6)+'" stroke="var(--border)" stroke-dasharray="3 3"/><text x="0" y="'+(y+3)+'">'+Math.round(hi-(hi-low)*i/2)+'</text>'
 }
 $('chart').innerHTML='<g font-size="10" fill="var(--sub)">'+label+'<text x="34" y="'+(H-2)+'">0 km</text><text x="'+(W-6)+'" y="'+(H-2)+'" text-anchor="end">'+r.km.toFixed(2)+' km</text></g><polygon points="34,'+(H-17)+' '+points+' '+(W-6)+','+(H-17)+'" fill="var(--accent)" opacity=".13"/><polyline stroke="var(--accent)" stroke-width="2.4" fill="none" points="'+points+'"/>'
}
function hideTip(){hoverPin=null;schedule();$('tip').hidden=true}
$('plot').onpointerleave=hideTip
$('plot').onpointermove=$('plot').onpointerdown=e=>{
 if(!active)return
 const {left,width}=$('plot').getBoundingClientRect(),f=Math.max(0,Math.min(1,(e.clientX-left-34)/(width-40)))
 const [km,h]=active.plotted[Math.round(f*(active.plotted.length-1))]
 let a=0,b=active.track.length-1
 while(b-a>1){const mid=(b+a)>>1;if(active.track[mid][3]<km)a=mid;else b=mid}
 const u=active.track[a],v=active.track[b],t=(km-u[3])/(v[3]-u[3]||1)
 hoverPin=[0,1,2].map(i=>u[i]+t*(v[i]-u[i]));schedule()
 $('tip').hidden=false;$('tip').textContent=km.toFixed(2)+' km · '+Math.round(h)+' m';$('tip').style.left=Math.min(width-112,f*(width-40))+'px'
}
new ResizeObserver(chart).observe($('plot'))
function profile(r){
 active=r;hideTip();drawLine(r)
 $('profile').hidden=!r
 if(!r)return
 $('stats').innerHTML=[['距离',r.km.toFixed(2)+' km'],['爬升',Math.round(r.up)+' m'],['下降',Math.round(r.down)+' m'],['最高',Math.round(r.peak)+' m']].map(([k,v])=>'<span>'+k+'<strong>'+v+'</strong></span>').join('')
 chart()
}

let legs=[],busy=false,worker,seq=0,generation=0
const jobs=new Map()
function request(payload){
 if(!worker){
  worker=new Worker('hike/route-worker.js')
  worker.onmessage=({data:r})=>{
   if(r.region){if(planning&&busy)$('hint').textContent=r.count?'正在连接相邻步道 · 已加载 '+r.count+' 个分区':'正在加载选点附近的步道…';return}
   const j=jobs.get(r.id);if(!j)return;jobs.delete(r.id);r.error?j.reject(Error(r.error)):j.resolve(r)}
  worker.onerror=()=>{for(const j of jobs.values())j.reject(Error('无法加载步行路网'));jobs.clear();worker.terminate();worker=null}
 }
 return new Promise((resolve,reject)=>{const id=++seq;jobs.set(id,{resolve,reject});worker.postMessage({id,...payload})})
}
function exportGPX(r){
 const xml='<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Rick的户外地图" xmlns="http://www.topografix.com/GPX/1/1"><metadata><desc>© OpenStreetMap contributors, ODbL · 估算高程</desc></metadata><trk><name>'+(r.candidate?'待核实 · ':'')+esc(r.name)+'</name><trkseg>'+r.track.map(([x,y,z])=>'<trkpt lon="'+x.toFixed(7)+'" lat="'+y.toFixed(7)+'"><ele>'+z.toFixed(1)+'</ele></trkpt>').join('')+'</trkseg></trk></gpx>'
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([xml],{type:'application/gpx+xml'}));a.download=(r.candidate?'待核实-':'')+r.name+'.gpx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000)
}
function view(r,plan=false){
 generation++;busy=false;planning=plan;current=r
 body.classList.remove('expanded','closed','peek');$('collapse').textContent='‹'
 body.classList.toggle('viewing',!!r||plan)
 $('browse').hidden=!!r||plan;$('detail').hidden=!r;$('planner').hidden=!plan
 $('plan').innerHTML=plan?'退出规划':icon('route')+'规划徒步'
 $('options').hidden=true;tracks();profile(r)
 updateLink()
}
function choose(r){
 if(!r)return
 view(r)
 $('detail').innerHTML='<button id="back">‹ 返回全部路线</button><h2>'+(r.candidate?'待核实 · ':'')+esc(r.name)+'</h2><span class="muted">'+esc(r.start)+' → '+esc(r.end)+'</span>'+
 (r.photos.length?'<div class="scenes">'+r.photos.map(({p})=>'<button data-pic="'+p.id+'">'+thumbnail(p)+'</button>').join('')+'</div>':'')+
 (r.candidate?'<p class="warning">'+esc(r.warning)+'</p>':'')+'<p>'+esc(r.summary)+'</p>'+estimate(r)+
 '<div class="row"><button id="export">导出 GPX</button><button id="grade" aria-pressed="'+$('slopes').checked+'">坡度着色</button><button id="fromEnd">终点接驳</button></div>'+
 (r.warning&&!r.candidate?'<p class="warning">'+esc(r.warning)+'</p>':'')+
 '<p>'+link(r.url,r.url.includes('2bulu.com/')?'两步路参考':r.url.includes('xiaohongshu.com/')?'小红书笔记':'路线资料')+(r.osm?'　'+link(r.osm,'轨迹来源'):'')+'</p><small>轨迹按开放路网整理，距离和爬升为估算。出发前请查阅'+link('https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202611/t20261103_4930070.html','防火提示')+'。</small>'
 $('detail').scrollTop=0
 const links=document.createElement('p')
 const query=bj?r.name.split(' · ')[0]:r.id[0]==='x'?r.name.split(' · ')[0]:r.name.split(' · ').at(-1)
 const keyword=encodeURIComponent(query)
 links.innerHTML=link('https://www.2bulu.com/track/search-'+keyword+'.htm','两步路查轨迹')+'　'+link('https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent((bj?'北京 ':'北京 ')+query+' 徒步'),'小红书看实拍')
 if(fieldNotes[r.id])links.innerHTML=link(...fieldNotes[r.id])+'<br><small>沿途参考，行程与本站线路可能不同。</small><br>'+links.innerHTML
 $('detail').append(links)
 $('back').onclick=()=>{view(null);homeWalk()}
 $('grade').onclick=()=>$('slopes').click()
 $('export').onclick=()=>exportGPX(r)
 $('fromEnd').onclick=async()=>{start();await addPoint(r.coords.at(-1));if(planning&&legs.length)await addPoint(null,true)}
 fit(r.coords)
}
function planState(){
 const coords=legs.flatMap((a,i)=>i?a.line.slice(1):a.line)
 const r=coords.length>1?measure({name:'北京徒步规划',coords}):null
 profile(r)
 set('pins',legs.map((v,i)=>pt(v.line.at(-1),{color:i===0?'#138369':i===legs.length-1?'#dd5538':'#1578bf'})))
 $('saveLine').disabled=$('lineFit').disabled=!r
 $('undo').disabled=$('exit').disabled=$('reset').disabled=!legs.length
 $('planInfo').innerHTML=(r?estimate(r):'')+(legs.some(l=>l.warning)?'<p class="warning">'+esc([...new Set(legs.map(l=>l.warning).filter(Boolean))].join(' '))+'</p>':'')
 const last=legs.at(-1)
 $('hint').textContent=last?.stop?'接驳至 '+last.stop.name+'，步行约 '+last.km.toFixed(2)+' km。':last?'已吸附步道。继续点选途经点或查找车站。':'点击地图选择起点，沿步行路网自动连接。'
}
async function addPoint(p,exit=false){
 if(busy)return message('正在计算上一段，请稍候')
 if(p&&!inside(p))return message('请选择北京境内的步道')
 busy=true;const token=generation
 $('hint').textContent='正在匹配步行路网…'
 const a=legs.at(-1)?.line.at(-1)
 try{
  const leg=await request({a:a||p,b:a?p:null,kind:exit?'exit':a?'route':'snap'})
  if(token!==generation)return
  if(a&&d(a,leg.line[0])>.0015)throw Error('接驳起点未重合，请重新选择路口')
  if(exit&&leg.line.length<2)throw Error('此处已接近车站')
  leg.line=await groundForLeg(leg.line)
  if(token!==generation)return
  legs.push(leg);planState()
  if(exit)fit(active?.coords||leg.line)
 }catch(e){if(token===generation){$('hint').textContent=e.message;message(e.message)}}
 finally{if(token===generation)busy=false}
}
function start(){
 view(null,true);legs=[];planState()
 request({kind:'warm'}).then(()=>{if(planning&&!busy&&!legs.length)$('hint').textContent='点击地图选择起点，沿步行路网自动连接。'}).catch(e=>{if(planning&&!busy)$('hint').textContent=e.message})
}
function finish(){
 if(legs.length>1&&!confirm('退出会清空本次规划。确定退出吗？'))return
 view(null);legs=[]
}
$('plan').onclick=()=>planning?finish():start()
$('finish').onclick=finish
$('undo').onclick=()=>{generation++;busy=false;legs.pop();planState()}
$('reset').onclick=()=>{generation++;busy=false;legs=[];planState()}
$('lineFit').onclick=()=>fit(active.coords)
$('saveLine').onclick=()=>exportGPX(active)
$('exit').onclick=()=>addPoint(null,true)
for(const id of ['pics','summits','supply','stops'])$(id).onchange=schedule
$('slopes').onchange=()=>{drawLine(active);$('grade')?.setAttribute('aria-pressed',$('slopes').checked);if(!active)message('打开路线或完成规划后查看坡度')}
$('info').onclick=()=>modal('<h2>北京徒步 · 数据与使用说明</h2><p>分段轨迹取自开放路网，北京路线按开放路网重建，非实测轨迹。请遵守防火封山、景区预约和现场管理要求。路况、门禁、渡溪及天气可能变化，规划结果不用于紧急救援。出发前请查看'+link('https://www.beijing.gov.cn/fuwu/bmfw/sy/jrts/202611/t20261103_4930070.html','森林防火提示')+'。</p><p>轨迹与路网 © '+link('https://www.openstreetmap.org/copyright','OpenStreetMap contributors · ODbL')+'，'+link('https://download.geofabrik.de/asia/china/beijing.html','Geofabrik')+'。坡度及高度采用 '+link('https://github.com/tilezen/joerd','AWS Terrain · SRTM')+' 约 30 米格网平滑估算。步行时间按每公里 15 分钟、每爬升 100 米加 10 分钟、下降 100 米加 2.5 分钟估算，未计停留。日落采用太阳位置近似计算。</p><p>地表分类来自 OpenStreetMap。与北京骑行共用地形、卫星及道路底图。</p><p>照片来自 Wikimedia Commons，点开可查看作者和许可。拍摄位置可能偏离山径，切勿为拍照离开正式步道。</p>')

async function boot(){

 const [r,p]=await Promise.all([get('catalog.json'),get('photos.json')])
 photos=p;trails=r
 for(const t of trails){
  let x=0,y=0,z=0;t.coords=[]
  for(let i=0;i<t.trace.length;i+=3)t.coords.push([(x+=t.trace[i])/1e6,(y+=t.trace[i+1])/1e6,(z+=t.trace[i+2])/10])
  delete t.trace
  measure(t);t.photos=near(t)
  t.sources=sources(t)
  t.words=compact([t.name,t.group,...t.sources,t.id,t.candidate?'路网线索 虚线':t.group+Number(t.id.slice(1)),t.area,t.aliases,t.start,t.end,t.summary,...t.photos.map(o=>o.p.name)].join(' '))
 }
 if(bj)for(const tag of ['本轮新增','两步路','小红书']){
  const count=trails.filter(r=>r.sources.includes(tag)).length
  if(count)$('group').add(new Option(tag,tag))
 }
 for(const group of new Set(trails.map(t=>t.group)))$('group').add(new Option(group,group))
 for(const key of ['plan','photosTab','routesTab'])$(key).disabled=false
 render()
 const shared=trails.find(r=>r.id===new URLSearchParams(location.search).get('trail'))
 if(shared&&enabled)choose(shared)
 if(bj){
  const el=$('unverified')
  el.onchange=()=>{if(!el.checked&&current?.candidate)view(null);if(!el.checked&&$('group').value==='待核实步道')$('group').value='';render()}
  $('candidateCount').textContent=trails.filter(t=>t.candidate).length
 }

}
boot().catch(e=>{console.error(e);$('list').innerHTML='<button onclick="location.reload()">地图数据未加载，点击重试</button>'})


 // Keep the bottom sheet out of the way during long pans. A tap restores it.
 $('handle').ontouchend=e=>{
  const dy=e.changedTouches[0].clientY-touch
  if(Math.abs(dy)<18)return
  e.preventDefault()
  const down=dy>0
  if(down&&!body.classList.contains('expanded'))body.classList.add('peek')
  else if(!down&&body.classList.contains('peek'))body.classList.remove('peek')
  else body.classList.toggle('expanded',!down)
 }
 $('handle').onclick=()=>{if(body.classList.contains('peek'))body.classList.remove('peek');else body.classList.toggle('expanded')}
 $('bike').onclick=e=>{e.preventDefault();switchToBike()}
 $('walk').onclick=e=>e.preventDefault()
 setupCities(root)
 $('locate').onclick=()=>navigator.geolocation?.getCurrentPosition(({coords:c})=>{
  const pos=[c.longitude,c.latitude]
  if(!inside(pos))return message('当前位置在北京地图范围以外')
  gps=pos;$('options').hidden=true;fit([pos])
 },()=>message('请允许定位并检查定位权限'))
 outer('walkHome').onclick=homeWalk
 outer('walkTools').onclick=()=>{$('options').hidden=!$('options').hidden;outer('styles').hidden=true}
 document.addEventListener('pointerdown',e=>{if(enabled&&e.target!==host&&!e.target.closest('#walkTools'))$('options').hidden=true})
 return {get enabled(){return enabled},click,schedule,
  show(){
   enabled=true;host.hidden=ink.hidden=false
   document.title='北京徒步 · Rick的户外地图'
   if(trails.length||!new URLSearchParams(location.search).has('trail'))updateLink()
   watchImages();schedule()
  },
  hide(){
   enabled=false;host.hidden=ink.hidden=true;$('options').hidden=true;clearTimeout(waitNear);images.disconnect()
   if($('modal').open)$('modal').close()
  }}
}
