var KEY='tousi128flash';
var sample={decks:[{name:'JavaScript Basics',cards:[
{front:'What keyword declares a block-scoped variable?',back:'let (or const for a constant)'},
{front:'What does === check that == does not?',back:'Type as well as value — no type conversion'},
{front:'How do you write a comment in JavaScript?',back:'// for one line, /* ... */ for many lines'},
{front:'What does array.push() do?',back:'Adds an item to the end of the array'},
{front:'What is NaN?',back:'"Not a Number" — result of an invalid numeric operation'},
{front:'Which method converts JSON text to an object?',back:'JSON.parse()'}]}],
activeDeck:0,order:[],pos:0,status:{}};
var state;
try{state=JSON.parse(localStorage.getItem(KEY))||JSON.parse(JSON.stringify(sample))}catch(e){state=JSON.parse(JSON.stringify(sample))}
if(!state.decks||!state.decks.length)state=JSON.parse(JSON.stringify(sample));
var editing=-1;
function $(id){return document.getElementById(id)}
function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function deck(){return state.decks[state.activeDeck]}
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function ensureOrder(){
 var n=deck().cards.length;
 if(!state.order||state.order.length!==n||state.order.some(function(i){return i>=n}))
  state.order=deck().cards.map(function(_,i){return i});
 if(state.pos>=n)state.pos=Math.max(0,n-1);
}
function statusKey(cardIdx){return state.activeDeck+':'+cardIdx}
function render(){
 ensureOrder();
 $('deckSel').innerHTML=state.decks.map(function(d,i){return '<option value="'+i+'"'+(i===state.activeDeck?' selected':'')+'>'+esc(d.name)+' ('+d.cards.length+')</option>'}).join('');
 var cards=deck().cards;
 var know=0,dont=0;
 cards.forEach(function(_,i){var s=state.status[statusKey(i)];if(s==='know')know++;else if(s==='dont')dont++});
 $('knowCount').textContent='Known: '+know;$('dontCount').textContent="Don't know: "+dont;
 $('progress').style.width=(cards.length?know/cards.length*100:0)+'%';
 if(!cards.length){
  $('pos').textContent='No cards';$('frontText').textContent='This deck is empty';$('backText').textContent='Add a card on the right.';
 }else{
  var ci=state.order[state.pos];
  $('pos').textContent='Card '+(state.pos+1)+' of '+cards.length;
  $('frontText').textContent=cards[ci].front;$('backText').textContent=cards[ci].back;
 }
 $('card3d').classList.remove('flipped');
 $('cardList').innerHTML=cards.map(function(c,i){
  var s=state.status[statusKey(i)];
  return '<div class="cardrow"><span>'+esc(c.front.slice(0,42))+(s==='know'?' [known]':s==='dont'?" [don't know]":'')+'</span>'+
  '<span><button class="ghost" data-edit="'+i+'">Edit</button> <button class="danger" data-del="'+i+'">Delete</button></span></div>'}).join('')||'<p>No cards yet.</p>';
 document.querySelectorAll('[data-edit]').forEach(function(b){b.onclick=function(){
  editing=+b.dataset.edit;$('frontIn').value=cards[editing].front;$('backIn').value=cards[editing].back;
  $('saveCard').textContent='Save changes';$('cancelEdit').style.display='inline-block';$('frontIn').focus();
 }});
 document.querySelectorAll('[data-del]').forEach(function(b){b.onclick=function(){
  var i=+b.dataset.del;
  if(confirm('Delete this card?')){deck().cards.splice(i,1);delete state.status[statusKey(i)];state.order=[];save();render()}
 }});
 save();
}
function move(dir){
 if(!deck().cards.length)return;
 state.pos=(state.pos+dir+deck().cards.length)%deck().cards.length;$('roundMsg').textContent='';render();
}
function mark(s){
 if(!deck().cards.length)return;
 var ci=state.order[state.pos];state.status[statusKey(ci)]=s;
 var cards=deck().cards,know=cards.filter(function(_,i){return state.status[statusKey(i)]==='know'}).length;
 if(state.pos<cards.length-1)state.pos++;
 else $('roundMsg').textContent='Round complete — you know '+know+' of '+cards.length+'. Shuffle or reset progress to go again.';
 render();
}
$('scene').onclick=function(){$('card3d').classList.toggle('flipped')};
$('nextBtn').onclick=function(){move(1)};$('prevBtn').onclick=function(){move(-1)};
$('knowBtn').onclick=function(){mark('know')};$('dontBtn').onclick=function(){mark('dont')};
$('shuffleBtn').onclick=function(){
 ensureOrder();
 for(var i=state.order.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=state.order[i];state.order[i]=state.order[j];state.order[j]=t}
 state.pos=0;$('roundMsg').textContent='Deck shuffled.';render();
};
$('resetProgress').onclick=function(){
 if(confirm('Reset know / don\'t-know progress for this deck?')){
  deck().cards.forEach(function(_,i){delete state.status[statusKey(i)]});state.pos=0;$('roundMsg').textContent='';render();
 }
};
$('deckSel').onchange=function(){state.activeDeck=+$('deckSel').value;state.order=[];state.pos=0;editing=-1;render()};
$('addDeck').onclick=function(){
 var name=$('newDeck').value.trim();
 if(!name){$('err').textContent='Enter a deck name.';return}
 if(state.decks.some(function(d){return d.name.toLowerCase()===name.toLowerCase()})){$('err').textContent='That deck already exists.';return}
 $('err').textContent='';state.decks.push({name:name,cards:[]});
 state.activeDeck=state.decks.length-1;state.order=[];state.pos=0;$('newDeck').value='';render();
};
$('delDeck').onclick=function(){
 if(state.decks.length===1){$('err').textContent='Keep at least one deck.';return}
 if(confirm('Delete deck "'+deck().name+'" and all its cards?')){
  state.decks.splice(state.activeDeck,1);state.activeDeck=0;state.order=[];state.pos=0;state.status={};render();
 }
};
$('saveCard').onclick=function(){
 var f=$('frontIn').value.trim(),b=$('backIn').value.trim();
 if(!f||!b){$('err').textContent='Both front and back are required.';return}
 $('err').textContent='';
 if(editing>=0){deck().cards[editing]={front:f,back:b};editing=-1;$('saveCard').textContent='Add card';$('cancelEdit').style.display='none'}
 else{deck().cards.push({front:f,back:b});state.order=[]}
 $('frontIn').value='';$('backIn').value='';render();
};
$('cancelEdit').onclick=function(){editing=-1;$('frontIn').value='';$('backIn').value='';$('saveCard').textContent='Add card';$('cancelEdit').style.display='none'};
document.addEventListener('keydown',function(e){
 if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
 if(e.key===' '){e.preventDefault();$('card3d').classList.toggle('flipped')}
 else if(e.key==='ArrowRight')move(1);else if(e.key==='ArrowLeft')move(-1);
});
render();
