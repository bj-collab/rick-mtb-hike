window.onresize=()=>{resize();if(world==='city'&&zoom<10)fullMap();else if(fitted)focusRoute()}
body.classList.toggle('hide',mobile());if(mobile())$('sideToggle').innerHTML=icon('search')
initRenderer();setTilt(pitch);resize();filter(false);focusRoute()

const sharedRoute=allMapped.find(a=>a.k===new URLSearchParams(location.search).get('route'))
if(sharedRoute)openSide(sharedRoute,[],true)
