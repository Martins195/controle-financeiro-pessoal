"use strict";
var CATS_OUT = ["Moradia","Alimentação","Transporte","Estudos","Lazer e jogos","Saúde","Celular e internet","Compras","Outros"];
var CATS_IN  = ["Trabalho e freela","Mesada","Vendas","Pix recebido","Outros"];
var CAT_COLORS = {"Moradia":"#2563eb","Alimentação":"#d98a12","Transporte":"#7c5cd6","Estudos":"#0c7a4d",
  "Lazer e jogos":"#d64541","Saúde":"#0e9bb5","Celular e internet":"#5d6f64","Compras":"#c2187a","Outros":"#8a8f98"};
var CAT_ICON = {"Moradia":"⌂","Alimentação":"◉","Transporte":"➤","Estudos":"▤","Lazer e jogos":"▶","Saúde":"+",
  "Celular e internet":"▣","Compras":"▦","Outros":"•","Trabalho e freela":"◆","Mesada":"●","Vendas":"▲","Pix recebido":"⬢"};

function pad(n){return (n<10?"0":"")+n}
function iso(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
function addMonths(dateStr, n){
  var p = dateStr.split("-").map(Number);
  var d = new Date(p[0], p[1]-1+n, 1);
  var last = new Date(d.getFullYear(), d.getMonth()+1, 0).getDate();
  d.setDate(Math.min(p[2], last));
  return iso(d);
}
function monthKey(dateStr){return dateStr.slice(0,7)}
function fmt(v){
  return v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
}
function fmtDate(s){
  var p=s.split("-"); return p[2]+"/"+p[1]+"/"+p[0];
}
function esc(s){
  return String(s).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
var uid = 1;
function nextId(){return "t"+(uid++)+"_"+Date.now().toString(36)}

/* ---------- dados de exemplo (relativos ao mês atual) ---------- */
function seedData(){
  var now = new Date();
  function d(monthOffset, day){
    var base = new Date(now.getFullYear(), now.getMonth()+monthOffset, 1);
    var last = new Date(base.getFullYear(), base.getMonth()+1, 0).getDate();
    return iso(new Date(base.getFullYear(), base.getMonth(), Math.min(day,last)));
  }
  function tx(desc, amount, type, cat, date, method, status){
    return {id:nextId(), desc:desc, amount:amount, type:type, cat:cat, date:date, method:method, status:status||"pago"};
  }
  var txs = [
    tx("Freela de edição", 650, "receita", "Trabalho e freela", d(-2,6), "Pix"),
    tx("Venda de conta de jogo", 180, "receita", "Vendas", d(-2,14), "Pix"),
    tx("Mercado do mês", 386.40, "despesa", "Alimentação", d(-2,8), "Cartão de débito"),
    tx("Passagens de ônibus", 132, "despesa", "Transporte", d(-2,10), "Dinheiro"),
    tx("Plano de celular", 54.90, "despesa", "Celular e internet", d(-2,15), "Cartão de crédito"),
    tx("Jogo na Steam", 74.99, "despesa", "Lazer e jogos", d(-2,20), "Pix"),
    tx("Freela de edição", 720, "receita", "Trabalho e freela", d(-1,5), "Pix"),
    tx("Mesada", 300, "receita", "Mesada", d(-1,7), "Pix"),
    tx("Mercado do mês", 412.75, "despesa", "Alimentação", d(-1,9), "Cartão de débito"),
    tx("Passagens de ônibus", 148, "despesa", "Transporte", d(-1,11), "Dinheiro"),
    tx("Curso online de JavaScript", 89.90, "despesa", "Estudos", d(-1,16), "Pix"),
    tx("Plano de celular", 54.90, "despesa", "Celular e internet", d(-1,15), "Cartão de crédito"),
    tx("Lanche com a galera", 96, "despesa", "Lazer e jogos", d(-1,22), "Pix"),
    tx("Freela de edição", 800, "receita", "Trabalho e freela", d(0,4), "Pix"),
    tx("Mesada", 300, "receita", "Mesada", d(0,6), "Pix"),
    tx("Mercado do mês", 398.20, "despesa", "Alimentação", d(0,8), "Cartão de débito"),
    tx("Passagens de ônibus", 140, "despesa", "Transporte", d(0,9), "Dinheiro"),
    tx("Material do curso", 67.50, "despesa", "Estudos", d(0,12), "Pix"),
    tx("Plano de celular", 54.90, "despesa", "Celular e internet", d(0,15), "Cartão de crédito"),
    tx("Jogo novo", 119.90, "despesa", "Lazer e jogos", d(0,18), "Pix"),
    tx("Fatura do cartão", 286.40, "despesa", "Compras", d(0,27), "Boleto", "pendente"),
    tx("Freela a receber", 450, "receita", "Trabalho e freela", d(0,28), "Pix", "pendente")
  ];
  return {
    txs: txs,
    budgets: {"Alimentação":500,"Transporte":200,"Estudos":150,"Lazer e jogos":200,"Celular e internet":100,"Compras":300,"Saúde":120,"Moradia":0,"Outros":100},
    goals: [
      {id:nextId(), name:"Notebook novo", target:2800, saved:950},
      {id:nextId(), name:"Reserva de emergência", target:1000, saved:320}
    ],
    seeded: true
  };
}

var state = seedData();
var now = new Date();
var viewMonth = now.getFullYear()+"-"+pad(now.getMonth()+1);
var formType = "despesa";
var editingId = null;

var $ = function(id){return document.getElementById(id)};

function toast(msg){
  var t=$("toast"); t.textContent=msg; t.classList.add("show");
  clearTimeout(t._h); t._h=setTimeout(function(){t.classList.remove("show")},2600);
}
function monthLabel(key){
  var p=key.split("-").map(Number);
  return new Date(p[0],p[1]-1,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
}
function shiftMonth(key,n){
  var p=key.split("-").map(Number);
  var d=new Date(p[0],p[1]-1+n,1);
  return d.getFullYear()+"-"+pad(d.getMonth()+1);
}
function monthTxs(key){
  return state.txs.filter(function(t){return monthKey(t.date)===key});
}
function sums(list){
  var inn=0,out=0,pendIn=0,pendOut=0;
  list.forEach(function(t){
    if(t.status==="pendente"){ if(t.type==="receita") pendIn+=t.amount; else pendOut+=t.amount; }
    else if(t.type==="receita") inn+=t.amount; else out+=t.amount;
  });
  return {inn:inn,out:out,net:inn-out,pendIn:pendIn,pendOut:pendOut};
}
function catTotals(list){
  var map={};
  list.filter(function(t){return t.type==="despesa"&&t.status==="pago"}).forEach(function(t){
    map[t.cat]=(map[t.cat]||0)+t.amount;
  });
  return Object.keys(map).map(function(c){return {cat:c,value:map[c]}})
    .sort(function(a,b){return b.value-a.value});
}

/* ---------- render ---------- */
function txRow(t){
  var isIn = t.type==="receita";
  return '<div class="txrow">'
    + '<div class="txicon '+(isIn?"in":"out")+'" aria-hidden="true">'+(CAT_ICON[t.cat]||"•")+'</div>'
    + '<div><div class="desc">'+esc(t.desc)+'</div>'
    + '<div class="meta"><span>'+esc(t.cat)+'</span><span>·</span><span>'+fmtDate(t.date)+'</span>'
    + '<span>·</span><span>'+esc(t.method)+'</span>'
    + '<span class="pill '+(t.status==="pago"?"paid":"pending")+'">'+(t.status==="pago"?(isIn?"Recebido":"Pago"):"Pendente")+'</span></div></div>'
    + '<div class="amount '+(isIn?"pos":"neg")+'">'+(isIn?"+":"−")+" "+fmt(t.amount)+'</div>'
    + '<div class="rowbtns">'
    + '<button type="button" data-edit="'+t.id+'" aria-label="Editar '+esc(t.desc)+'">✎</button>'
    + '<button type="button" class="del" data-del="'+t.id+'" aria-label="Excluir '+esc(t.desc)+'">✕</button>'
    + '</div></div>';
}

function render(){
  var list = monthTxs(viewMonth);
  var s = sums(list);
  var total = sums(state.txs);
  $("monthTitle").textContent = monthLabel(viewMonth);
  $("heroBalance").textContent = fmt(total.net);
  $("heroBalanceSub").textContent = total.net>=0
    ? "no azul — continua assim" : "no vermelho — hora de segurar os gastos";
  $("kpiIn").textContent = fmt(s.inn);
  $("kpiInSub").textContent = list.filter(function(t){return t.type==="receita"&&t.status==="pago"}).length+" entradas pagas";
  $("kpiOut").textContent = fmt(s.out);
  $("kpiOutSub").textContent = list.filter(function(t){return t.type==="despesa"&&t.status==="pago"}).length+" saídas pagas";
  $("kpiNet").textContent = fmt(s.net);
  $("kpiNet").className = s.net>=0 ? "pos" : "neg";
  $("kpiNetSub").textContent = s.inn>0
    ? (s.net>=0 ? "sobrou "+Math.round(s.net/s.inn*100)+"% do que entrou" : "gastou "+Math.round(-s.net/s.inn*100)+"% a mais do que entrou")
    : "sem receitas pagas neste mês";
  $("kpiPending").textContent = fmt(s.pendOut);
  $("kpiPendingSub").textContent = s.pendIn>0 ? "a receber: "+fmt(s.pendIn) : "nada a receber neste mês";
  $("seedNotice").style.display = state.seeded ? "" : "none";

  /* gráfico 6 meses */
  var months=[]; for(var i=5;i>=0;i--) months.push(shiftMonth(viewMonth,-i));
  var data = months.map(function(m){return {key:m, s:sums(monthTxs(m))}});
  var max = Math.max.apply(null, data.map(function(d){return Math.max(d.s.inn,d.s.out)}).concat([1]));
  $("barChart").innerHTML = data.map(function(d){
    var label = new Date(d.key.split("-")[0], d.key.split("-")[1]-1, 1)
      .toLocaleDateString("pt-BR",{month:"short"}).replace(".","");
    return '<div class="col" title="'+monthLabel(d.key)+': receitas '+fmt(d.s.inn)+', despesas '+fmt(d.s.out)+'">'
      + '<div class="bars"><div class="bar in" style="height:'+Math.max(2,d.s.inn/max*100)+'%"></div>'
      + '<div class="bar out" style="height:'+Math.max(2,d.s.out/max*100)+'%"></div></div>'
      + '<label>'+label+'</label></div>';
  }).join("");

  /* donut por categoria */
  var cats = catTotals(list);
  var catSum = cats.reduce(function(a,c){return a+c.value},0);
  if(!cats.length){
    $("donutArea").innerHTML = '<div class="empty">Nenhuma despesa paga neste mês ainda.<br>Quando lançar, o gráfico aparece aqui.</div>';
  } else {
    var R=58, C=2*Math.PI*R, offset=0, circles="";
    cats.forEach(function(c){
      var frac=c.value/catSum, len=frac*C;
      circles += '<circle cx="75" cy="75" r="'+R+'" fill="none" stroke="'+(CAT_COLORS[c.cat]||"#999")
        +'" stroke-width="22" stroke-dasharray="'+Math.max(0,len-2)+" "+(C-len+2)
        +'" stroke-dashoffset="'+(-offset)+'" transform="rotate(-90 75 75)"/>';
      offset+=len;
    });
    $("donutArea").innerHTML = '<div class="donut-wrap">'
      + '<svg class="donut" viewBox="0 0 150 150" role="img" aria-label="Gráfico de despesas por categoria">'+circles
      + '<text x="75" y="72" text-anchor="middle" font-size="13" font-weight="800" fill="currentColor">'+fmt(catSum)+'</text>'
      + '<text x="75" y="90" text-anchor="middle" font-size="10" fill="currentColor" opacity=".6">em despesas</text></svg>'
      + '<div class="catlist">'+cats.map(function(c){
          return '<div class="catrow"><span class="name"><span class="dot" style="background:'
            +(CAT_COLORS[c.cat]||"#999")+'"></span>'+esc(c.cat)+'</span>'
            + '<span class="val">'+fmt(c.value)+' · '+Math.round(c.value/catSum*100)+'%</span></div>';
        }).join("")+'</div></div>';
  }

  /* recentes */
  var recent = state.txs.slice().sort(function(a,b){return b.date.localeCompare(a.date)}).slice(0,6);
  $("recentList").innerHTML = recent.length ? recent.map(txRow).join("")
    : '<div class="empty">Nada por aqui ainda. Adiciona teu primeiro lançamento.</div>';

  renderTxList(); renderBudgets(); renderGoals(); renderReport(list, s, cats, catSum);
  bindRowButtons();
}

function renderTxList(){
  var q = $("q").value.trim().toLowerCase();
  var ft = $("filterType").value, fs = $("filterStatus").value, scope = $("filterScope").value;
  var list = state.txs.filter(function(t){
    if(scope==="month" && monthKey(t.date)!==viewMonth) return false;
    if(ft && t.type!==ft) return false;
    if(fs && t.status!==fs) return false;
    if(q && (t.desc+" "+t.cat).toLowerCase().indexOf(q)===-1) return false;
    return true;
  }).sort(function(a,b){return b.date.localeCompare(a.date)});
  $("txList").innerHTML = list.length ? list.map(txRow).join("")
    : '<div class="empty">Nenhum lançamento encontrado com esses filtros.</div>';
}

function renderBudgets(){
  var spent = {};
  catTotals(monthTxs(viewMonth)).forEach(function(c){spent[c.cat]=c.value});
  $("budgetList").innerHTML = CATS_OUT.map(function(cat){
    var limit = state.budgets[cat]||0, used = spent[cat]||0;
    var pct = limit>0 ? used/limit*100 : 0;
    var cls = pct>=100 ? "over" : pct>=80 ? "warn" : "";
    var msg = limit<=0 ? "Sem teto definido pra esta categoria."
      : pct>=100 ? "Estourou o teto em "+fmt(used-limit)+"."
      : "Restam "+fmt(limit-used)+" neste mês.";
    return '<div class="budget"><div class="top">'
      + '<b><span class="dot" style="background:'+(CAT_COLORS[cat]||"#999")+'"></span>'+esc(cat)+'</b>'
      + '<span class="nums">'+fmt(used)+' de</span>'
      + '<input type="number" min="0" step="10" inputmode="decimal" value="'+limit+'" data-budget="'+esc(cat)+'" aria-label="Teto mensal de '+esc(cat)+'">'
      + '</div><div class="meter"><i class="'+cls+'" style="width:'+Math.min(100,pct)+'%"></i></div>'
      + '<div class="msg '+(pct>=100&&limit>0?"over":"")+'">'+msg+'</div></div>';
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-budget]"), function(inp){
    inp.addEventListener("change", function(){
      var v = parseFloat(inp.value);
      state.budgets[inp.getAttribute("data-budget")] = isNaN(v)||v<0 ? 0 : v;
      state.seeded = state.seeded && false;
      render(); toast("Orçamento atualizado.");
    });
  });
}

function renderGoals(){
  if(!state.goals.length){
    $("goalList").innerHTML = '<div class="empty">Nenhuma meta ainda. Cria a primeira ali em cima.</div>';
    return;
  }
  $("goalList").innerHTML = state.goals.map(function(g){
    var pct = Math.min(100, g.target>0 ? g.saved/g.target*100 : 0);
    var done = g.saved>=g.target;
    return '<div class="goal"><div class="top"><b>'+esc(g.name)+(done?" ✓":"")+'</b>'
      + '<span class="nums">'+fmt(g.saved)+' / '+fmt(g.target)+' · '+Math.round(pct)+'%</span></div>'
      + '<div class="meter"><i style="width:'+pct+'%"></i></div>'
      + '<div class="msg" style="color:var(--muted);font-size:.88rem">'
      + (done ? "Meta batida. Parabéns!" : "Faltam "+fmt(g.target-g.saved)+".")+'</div>'
      + '<div class="actions"><input type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Valor R$" id="add-'+g.id+'" aria-label="Valor pra guardar em '+esc(g.name)+'">'
      + '<button class="btn small primary" type="button" data-goal-add="'+g.id+'">Guardar</button>'
      + '<button class="btn small danger" type="button" data-goal-del="'+g.id+'">Excluir</button></div></div>';
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll("[data-goal-add]"), function(btn){
    btn.addEventListener("click", function(){
      var id = btn.getAttribute("data-goal-add");
      var inp = $("add-"+id), v = parseFloat(inp.value);
      if(isNaN(v)||v<=0){ toast("Digita um valor válido pra guardar."); return; }
      state.goals.forEach(function(g){ if(g.id===id) g.saved = Math.round((g.saved+v)*100)/100; });
      render(); toast("Guardado na meta.");
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-goal-del]"), function(btn){
    btn.addEventListener("click", function(){
      if(btn.dataset.confirm){ 
        state.goals = state.goals.filter(function(g){return g.id!==btn.getAttribute("data-goal-del")});
        render(); toast("Meta excluída.");
      } else { btn.dataset.confirm="1"; btn.textContent="Confirmar?"; }
    });
  });
}

function renderReport(list, s, cats, catSum){
  $("reportTitle").textContent = "Relatório de " + monthLabel(viewMonth);
  var paidOut = list.filter(function(t){return t.type==="despesa"&&t.status==="pago"});
  var biggest = paidOut.slice().sort(function(a,b){return b.amount-a.amount})[0];
  var p = viewMonth.split("-").map(Number);
  var daysInMonth = new Date(p[0], p[1], 0).getDate();
  var savingsRate = s.inn>0 ? Math.round(s.net/s.inn*100) : 0;
  var stats = [
    ["Receitas pagas", fmt(s.inn), "tudo que entrou no mês"],
    ["Despesas pagas", fmt(s.out), paidOut.length+" saídas registradas"],
    ["Taxa de economia", (s.inn>0? savingsRate+"%" : "—"), s.net>=0 ? "do que entrou, isso sobrou" : "mês fechou no vermelho"],
    ["Gasto médio por dia", fmt(s.out/daysInMonth), "despesas divididas pelos "+daysInMonth+" dias do mês"],
    ["Maior despesa", biggest? fmt(biggest.amount) : "—", biggest? esc(biggest.desc)+" · "+fmtDate(biggest.date) : "nenhuma despesa paga"],
    ["Pendências", fmt(s.pendOut), s.pendIn>0 ? "a receber: "+fmt(s.pendIn) : "nada a receber"]
  ];
  $("reportGrid").innerHTML = stats.map(function(st){
    return '<div class="stat"><small>'+st[0]+'</small><strong>'+st[1]+'</strong><span>'+st[2]+'</span></div>';
  }).join("");
  $("ranking").innerHTML = cats.length ? cats.map(function(c,i){
    var pct = catSum>0 ? c.value/catSum*100 : 0;
    return '<div class="budget"><div class="top"><b>'+(i+1)+'. <span class="dot" style="background:'
      +(CAT_COLORS[c.cat]||"#999")+'"></span>'+esc(c.cat)+'</b>'
      + '<span class="nums">'+fmt(c.value)+' · '+Math.round(pct)+'%</span></div>'
      + '<div class="meter"><i style="width:'+pct+'%;background:'+(CAT_COLORS[c.cat]||"#999")+'"></i></div></div>';
  }).join("") : '<div class="empty">Sem despesas pagas neste mês pra ranquear.</div>';

  var insight;
  if(s.inn===0 && s.out===0) insight = "Mês sem movimentação paga. Lança tuas receitas e despesas pra ver a leitura aqui.";
  else if(s.net<0) insight = "Neste mês saiu "+fmt(-s.net)+" a mais do que entrou. "
    + (cats.length ? "O maior peso foi "+cats[0].cat+" ("+fmt(cats[0].value)+") — é por aí que vale começar a cortar." : "");
  else if(savingsRate>=20) insight = "Mês forte: sobrou "+fmt(s.net)+", ou seja, "+savingsRate+"% do que entrou. "
    + "Uma boa é jogar esse valor direto numa meta antes de gastar.";
  else insight = "Mês no azul, com sobra de "+fmt(s.net)+" ("+savingsRate+"% do que entrou). "
    + (cats.length ? "A categoria que mais pesou foi "+cats[0].cat+", com "+fmt(cats[0].value)+"." : "");
  if(s.pendOut>0) insight += " Fica de olho: ainda tem "+fmt(s.pendOut)+" pendente pra pagar neste mês.";
  $("insight").textContent = insight;
}

/* ---------- interações ---------- */
function bindRowButtons(){
  Array.prototype.forEach.call(document.querySelectorAll("[data-edit]"), function(btn){
    btn.onclick = function(){ startEdit(btn.getAttribute("data-edit")); };
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-del]"), function(btn){
    btn.onclick = function(){
      if(btn.dataset.confirm){
        state.txs = state.txs.filter(function(t){return t.id!==btn.getAttribute("data-del")});
        if(editingId===btn.getAttribute("data-del")) resetForm();
        render(); toast("Lançamento excluído.");
      } else {
        btn.dataset.confirm="1"; btn.textContent="Excluir?"; btn.classList.add("confirm");
        setTimeout(function(){ if(btn.isConnected){btn.dataset.confirm="";btn.textContent="✕";btn.classList.remove("confirm");} },3000);
      }
    };
  });
}

function setFormType(type){
  formType = type;
  $("typeIn").className = type==="receita" ? "on-in" : "";
  $("typeOut").className = type==="despesa" ? "on-out" : "";
  var cats = type==="receita" ? CATS_IN : CATS_OUT;
  $("fCat").innerHTML = cats.map(function(c){return '<option>'+esc(c)+'</option>'}).join("");
}
function resetForm(){
  editingId = null;
  $("txForm").reset();
  $("fDate").value = iso(new Date());
  setFormType("despesa");
  $("formTitle").textContent = "Novo lançamento";
  $("saveBtn").textContent = "Adicionar lançamento";
  $("cancelEdit").hidden = true;
  $("fRepeat").disabled = false;
  $("formHint").textContent = "";
}
function startEdit(id){
  var t = state.txs.filter(function(x){return x.id===id})[0];
  if(!t) return;
  editingId = id;
  switchView("tx");
  setFormType(t.type);
  $("fDesc").value = t.desc;
  $("fAmount").value = t.amount;
  $("fCat").value = t.cat;
  $("fDate").value = t.date;
  $("fMethod").value = t.method;
  $("fStatus").value = t.status;
  $("fRepeat").value = "1"; $("fRepeat").disabled = true;
  $("formTitle").textContent = "Editar lançamento";
  $("saveBtn").textContent = "Salvar alterações";
  $("cancelEdit").hidden = false;
  $("formHint").textContent = "Editando: "+t.desc;
  $("fDesc").focus();
}

$("typeIn").addEventListener("click", function(){ setFormType("receita"); });
$("typeOut").addEventListener("click", function(){ setFormType("despesa"); });
$("cancelEdit").addEventListener("click", resetForm);

$("txForm").addEventListener("submit", function(e){
  e.preventDefault();
  var desc = $("fDesc").value.trim();
  var amount = parseFloat($("fAmount").value);
  var date = $("fDate").value;
  if(!desc || isNaN(amount) || amount<=0 || !date){ toast("Preenche descrição, valor e data."); return; }
  amount = Math.round(amount*100)/100;
  if(editingId){
    state.txs.forEach(function(t){
      if(t.id===editingId){
        t.desc=desc; t.amount=amount; t.type=formType; t.cat=$("fCat").value;
        t.date=date; t.method=$("fMethod").value; t.status=$("fStatus").value;
      }
    });
    toast("Lançamento atualizado.");
  } else {
    var repeat = parseInt($("fRepeat").value,10)||1;
    for(var i=0;i<repeat;i++){
      state.txs.push({id:nextId(), desc:desc, amount:amount, type:formType, cat:$("fCat").value,
        date:addMonths(date,i), method:$("fMethod").value,
        status: i===0 ? $("fStatus").value : "pendente"});
    }
    toast(repeat>1 ? "Lançamento criado e repetido por "+repeat+" meses." : "Lançamento adicionado.");
  }
  state.seeded = false;
  viewMonth = monthKey(date);
  resetForm(); render();
});

$("goalForm").addEventListener("submit", function(e){
  e.preventDefault();
  var name=$("gName").value.trim(), target=parseFloat($("gTarget").value), saved=parseFloat($("gSaved").value)||0;
  if(!name || isNaN(target) || target<=0){ toast("Preenche nome e valor alvo da meta."); return; }
  state.goals.push({id:nextId(), name:name, target:target, saved:Math.max(0,saved)});
  state.seeded=false;
  e.target.reset(); render(); toast("Meta criada. Bora guardar.");
});

function switchView(name, keepScroll){
  Array.prototype.forEach.call(document.querySelectorAll("nav.tabs button"), function(b){
    b.setAttribute("aria-selected", b.getAttribute("data-view")===name ? "true" : "false");
  });
  Array.prototype.forEach.call(document.querySelectorAll("section.view"), function(s){
    s.classList.toggle("active", s.id==="view-"+name);
  });
  if(!keepScroll) window.scrollTo({top:0, behavior:"smooth"});
}
Array.prototype.forEach.call(document.querySelectorAll("nav.tabs button"), function(b){
  b.addEventListener("click", function(){ switchView(b.getAttribute("data-view")); });
});
Array.prototype.forEach.call(document.querySelectorAll("[data-goto]"), function(b){
  b.addEventListener("click", function(){ switchView(b.getAttribute("data-goto")); });
});
$("heroAdd").addEventListener("click", function(){ switchView("tx"); $("fDesc").focus(); });

$("prevMonth").addEventListener("click", function(){ viewMonth=shiftMonth(viewMonth,-1); render(); });
$("nextMonth").addEventListener("click", function(){ viewMonth=shiftMonth(viewMonth,1); render(); });
$("todayMonth").addEventListener("click", function(){
  var n=new Date(); viewMonth=n.getFullYear()+"-"+pad(n.getMonth()+1); render();
});
["q","filterType","filterStatus","filterScope"].forEach(function(id){
  $(id).addEventListener("input", function(){ renderTxList(); bindRowButtons(); });
});

$("clearSeed").addEventListener("click", function(){
  state = {txs:[], budgets:state.budgets, goals:[], seeded:false};
  resetForm(); render(); switchView("tx");
  toast("Exemplos apagados. Agora é com teus números.");
});

/* ---------- exportar / importar ---------- */
function download(name, content, type){
  var blob = new Blob([content], {type:type});
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(a.href); }, 2000);
}
function exportJson(){
  download("controle-financeiro-backup.json",
    JSON.stringify({app:"controle-financeiro-pessoal", version:1, exportedAt:new Date().toISOString(),
      txs:state.txs, budgets:state.budgets, goals:state.goals}, null, 2),
    "application/json");
  toast("Backup exportado. Guarda esse arquivo.");
}
$("exportJson").addEventListener("click", exportJson);
$("heroExport").addEventListener("click", exportJson);
$("exportCsv").addEventListener("click", function(){
  var rows = [["Data","Descricao","Tipo","Categoria","Forma","Situacao","Valor"]];
  state.txs.slice().sort(function(a,b){return a.date.localeCompare(b.date)}).forEach(function(t){
    rows.push([fmtDate(t.date), t.desc, t.type, t.cat, t.method, t.status,
      String(t.type==="despesa" ? -t.amount : t.amount).replace(".",",")]);
  });
  var csv = rows.map(function(r){
    return r.map(function(c){ return '"'+String(c).replace(/"/g,'""')+'"'; }).join(";");
  }).join("\r\n");
  download("controle-financeiro.csv", "﻿"+csv, "text/csv;charset=utf-8");
  toast("CSV exportado — abre no Excel ou Google Planilhas.");
});
$("importFile").addEventListener("change", function(e){
  var file = e.target.files[0];
  if(!file) return;
  var reader = new FileReader();
  reader.onload = function(){
    try{
      var data = JSON.parse(reader.result);
      if(!Array.isArray(data.txs)) throw new Error("formato");
      state.txs = data.txs.filter(function(t){
        return t && t.desc && typeof t.amount==="number" && t.date;
      }).map(function(t){
        return {id:t.id||nextId(), desc:String(t.desc), amount:t.amount,
          type:t.type==="receita"?"receita":"despesa", cat:String(t.cat||"Outros"),
          date:String(t.date), method:String(t.method||"Pix"),
          status:t.status==="pendente"?"pendente":"pago"};
      });
      if(data.budgets && typeof data.budgets==="object") state.budgets = data.budgets;
      if(Array.isArray(data.goals)) state.goals = data.goals;
      state.seeded = false;
      if(state.txs.length){
        var latest = state.txs.map(function(t){return t.date}).sort().pop();
        viewMonth = monthKey(latest);
      }
      render(); toast("Backup importado com sucesso.");
    }catch(err){
      toast("Esse arquivo não é um backup válido do app.");
    }
    e.target.value = "";
  };
  reader.readAsText(file);
});
$("copySummary").addEventListener("click", function(){
  var list = monthTxs(viewMonth), s = sums(list), cats = catTotals(list);
  var text = "Controle Financeiro — " + monthLabel(viewMonth) + "\n"
    + "Receitas: " + fmt(s.inn) + "\nDespesas: " + fmt(s.out) + "\nSaldo do mês: " + fmt(s.net)
    + (s.pendOut>0 ? "\nA pagar (pendente): " + fmt(s.pendOut) : "")
    + (cats.length ? "\nMaior categoria: " + cats[0].cat + " (" + fmt(cats[0].value) + ")" : "");
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){ toast("Resumo copiado."); },
      function(){ toast("Não consegui copiar automaticamente."); });
  } else toast("Cópia não disponível neste navegador.");
});

/* ---------- Realzinho: tutorial guiado ---------- */
/* O Realzinho tem uma pose desenhada pra cada passo do tutorial:
   braços, expressão, direção do olhar e um objeto que combina com o assunto. */
function sparkle(x, y, s, color, delay){
  return '<g transform="translate('+x+' '+y+') scale('+s+')">'
    + '<path class="sparkle" style="animation-delay:'+delay+'s" fill="'+color+'" '
    + 'd="M0 -8 Q1.7 -1.7 8 0 Q1.7 1.7 0 8 Q-1.7 1.7 -8 0 Q-1.7 -1.7 0 -8 Z"/></g>';
}
function hand(x, y, r){
  return '<circle cx="'+x+'" cy="'+y+'" r="'+(r||6.5)+'" fill="#ffd968" stroke="#c98a0e" stroke-width="2.5"/>';
}
var POSES = {
  /* acenando, olhinho feliz */
  wave: {armL:"M28 66Q14 72 12 84", handL:[12,86], armR:"M92 64Q106 58 110 44", handR:[111,41],
    eyes:"happy", brows:"up", mouth:"grin",
    propFront: sparkle(15,24,.8,"#b8e62e",0) + sparkle(105,15,.65,"#f0a83c",.5) + sparkle(114,70,.55,"#0c7a4d",1)},
  /* apontando pra cima, apresentando os números */
  present: {armL:"M28 66Q11 68 7 56", handL:[6,53], armR:"M92 64Q107 54 105 36", handR:[105,33],
    extraArmR:'<path d="M105 33V24" stroke="#c98a0e" stroke-width="5" stroke-linecap="round"/>',
    eyes:"normal", gaze:[0,-2.2], brows:"up", mouth:"smile",
    propFront:'<circle class="point-ring" cx="105" cy="19" r="8.5" fill="none" stroke="#b8e62e" stroke-width="3"/>'
      + sparkle(105,19,.7,"#b8e62e",0)},
  /* segurando um quadro com as barrinhas crescendo */
  chart: {armL:"M28 66Q16 78 30 94", handL:[31,95], armR:"M92 64Q104 78 90 94", handR:[89,95],
    eyes:"normal", gaze:[0,1.6], brows:"up", mouth:"grin", bowtie:false,
    propFront:'<rect x="30" y="80" width="60" height="29" rx="5" fill="#ffffff" stroke="#263238" stroke-width="3"/>'
      + '<rect class="bar-grow" style="animation-delay:0s" x="39" y="94" width="8" height="9" rx="2" fill="#0c7a4d"/>'
      + '<rect class="bar-grow" style="animation-delay:.12s" x="52" y="88" width="8" height="15" rx="2" fill="#d64541"/>'
      + '<rect class="bar-grow" style="animation-delay:.24s" x="65" y="85" width="8" height="18" rx="2" fill="#f0a83c"/>'
      + '<rect class="bar-grow" style="animation-delay:.36s" x="78" y="91" width="8" height="12" rx="2" fill="#2563eb"/>'
      + '<path d="M36 103H84" stroke="#263238" stroke-width="2.5" stroke-linecap="round"/>'
      + hand(31,95,6) + hand(89,95,6)},
  /* escrevendo no papelzinho, língua de fora de concentração */
  write: {armL:"M28 66Q16 80 32 92", handL:[33,94], armR:"M92 64Q103 81 85 90", handR:[83,91],
    eyes:"normal", gaze:[1.6,2], brows:"concentrated", mouth:"tongue", bowtie:false,
    propFront:'<g transform="rotate(-4 58 97)"><rect x="32" y="83" width="52" height="30" rx="4" fill="#ffffff" stroke="#263238" stroke-width="3"/>'
      + '<path class="paper-line" style="animation-delay:.15s" d="M39 92h24" stroke="#9db3a5" stroke-width="3" stroke-linecap="round"/>'
      + '<path class="paper-line" style="animation-delay:.45s" d="M39 99h30" stroke="#9db3a5" stroke-width="3" stroke-linecap="round"/>'
      + '<path class="paper-line" style="animation-delay:.75s" d="M39 106h18" stroke="#9db3a5" stroke-width="3" stroke-linecap="round"/>'
      + '<path class="paper-line" style="animation-delay:1s" d="M65 104l4 4 7-8" fill="none" stroke="#0c7a4d" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>'
      + hand(33,94,6)
      + '<g class="pencil-scribble"><g transform="translate(83 91) rotate(40)">'
      + '<rect x="-3.4" y="-25" width="6.8" height="20" rx="1.5" fill="#0c7a4d" stroke="#07351f" stroke-width="1.6"/>'
      + '<rect x="-3.2" y="-28" width="6.4" height="4.5" rx="1.5" fill="#ff8a7a" stroke="#d96a5a" stroke-width="1.2"/>'
      + '<polygon points="-3.2,-5 3.2,-5 0,3.5" fill="#ffe3b3" stroke="#b97d0a" stroke-width="1.4"/>'
      + '<polygon points="-1.3,-1.4 1.3,-1.4 0,3.5" fill="#263238"/></g>' + hand(83,91,6) + '</g>'},
  /* procurando com a lupa, olhar varrendo de um lado pro outro */
  search: {armL:"M28 66Q12 74 20 86", handL:[21,87], armR:"M92 64Q105 66 107 72", handR:[108,74],
    eyes:"normal", gaze:[0,0], brows:"up", mouth:"ooh",
    propFront:'<g class="lens-sway"><path d="M103 56L108 73" stroke="#263238" stroke-width="6.5" stroke-linecap="round"/>'
      + '<circle cx="98" cy="42" r="16.5" fill="rgba(165,220,255,.38)" stroke="#263238" stroke-width="4"/>'
      + '<path d="M89 34Q93 29 99 28" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity=".85"/>'
      + hand(108,74,6) + '</g>'},
  /* escudo na frente: daqui o orçamento não passa */
  guard: {armL:"M28 66Q14 80 36 92", handL:[38,94], armR:"M92 64Q106 80 84 92", handR:[82,94],
    eyes:"normal", gaze:[0,0], brows:"determined", mouth:"determined", bowtie:false, legs:"planted",
    propFront:'<g class="shield-thump"><path d="M60 75 L83 82 V97 Q83 112 60 119 Q37 112 37 97 V82 Z" fill="#0c7a4d" stroke="#07351f" stroke-width="3"/>'
      + '<path d="M60 81 L77 86.5 V97 Q77 108 60 113.5 Q43 108 43 97 V86.5 Z" fill="none" stroke="#b8e62e" stroke-width="2.5"/>'
      + '<polyline points="50,97 57,104 71,89" fill="none" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>'
      + hand(38,94,6) + hand(82,94,6) + '</g>'},
  /* bandeirinha da meta levantada, olhinho de estrela */
  goal: {armL:"M28 66Q12 60 10 46", handL:[10,43], armR:"M92 64Q104 56 104 43", handR:[104,41],
    eyes:"star", brows:"up", mouth:"grin", legs:"kick",
    propBack:'<path d="M104 42V9" stroke="#7a4d05" stroke-width="4" stroke-linecap="round"/>'
      + '<g class="flag-wave"><path d="M104 7 Q119 2 128 10 Q119 18 104 21 Z" fill="#0c7a4d"/>'
      + '<polygon points="114,7 115.6,10.4 119.3,10.9 116.6,13.4 117.3,17.1 114,15.2 110.7,17.1 111.4,13.4 108.7,10.9 112.4,10.4" fill="#ffffff"/></g>',
    propFront: sparkle(17,20,.7,"#b8e62e",.2) + sparkle(30,36,.5,"#f0a83c",.8) + hand(104,41,6)},
  /* relatório na mão e ajustando os óculos pra analisar */
  analyze: {armL:"M28 66Q13 74 16 88", handL:[17,90], armR:"M92 64Q106 52 90 47", handR:[88,46],
    eyes:"squint", gaze:[-2,1.2], brows:"oneUp", mouth:"thoughtful",
    propFront:'<g class="paper-flutter"><g transform="rotate(-6 17 72)">'
      + '<rect x="3" y="49" width="29" height="45" rx="3" fill="#ffffff" stroke="#263238" stroke-width="3"/>'
      + '<path class="paper-line" style="animation-delay:.1s" d="M8 59h19" stroke="#9db3a5" stroke-width="3" stroke-linecap="round"/>'
      + '<path class="paper-line" style="animation-delay:.35s" d="M8 66h19" stroke="#9db3a5" stroke-width="3" stroke-linecap="round"/>'
      + '<path class="paper-line" style="animation-delay:.6s" d="M8 73h13" stroke="#9db3a5" stroke-width="3" stroke-linecap="round"/>'
      + '<circle cx="17.5" cy="85" r="6" fill="none" stroke="#dce5dc" stroke-width="4"/>'
      + '<circle cx="17.5" cy="85" r="6" fill="none" stroke="#0c7a4d" stroke-width="4" stroke-dasharray="24 38" transform="rotate(-90 17.5 85)"/></g>'
      + hand(17,90,6) + '</g>'},
  /* os dois braços pra cima, pulando de alegria */
  celebrate: {armL:"M28 66Q12 56 10 40", handL:[10,37], armR:"M92 64Q108 54 110 38", handR:[110,35],
    eyes:"happy", brows:"up", mouth:"open",
    propFront: sparkle(13,22,.85,"#b8e62e",0) + sparkle(105,13,.7,"#f0a83c",.4)
      + sparkle(114,62,.55,"#0c7a4d",.9) + sparkle(7,64,.5,"#f0a83c",1.2)}
};
function coinEyes(p){
  if(p.eyes==="happy")
    return '<path d="M39 54Q47 45 55 54M65 54Q73 45 81 54" fill="none" stroke="#263238" stroke-width="4" stroke-linecap="round"/>';
  if(p.eyes==="star")
    return '<polygon class="star-eye" fill="#e07b12" stroke="#7a4d05" stroke-width="1.4" stroke-linejoin="round" '
      + 'points="47,44 49.2,49.8 55.4,50.2 50.6,54 52.2,60 47,56.6 41.8,60 43.4,54 38.6,50.2 44.8,49.8"/>'
      + '<polygon class="star-eye" style="animation-delay:.35s" fill="#e07b12" stroke="#7a4d05" stroke-width="1.4" stroke-linejoin="round" '
      + 'points="73,44 75.2,49.8 81.4,50.2 76.6,54 78.2,60 73,56.6 67.8,60 69.4,54 64.6,50.2 70.8,49.8"/>';
  var g = p.gaze || [0,0];
  var pupils = '<g class="gaze" transform="translate('+g[0]+' '+g[1]+')">'
    + '<g class="eye"><circle cx="47" cy="52" r="4.2" fill="#263238"/><circle cx="48.5" cy="50.5" r="1.3" fill="#ffffff"/></g>'
    + '<g class="eye"><circle cx="73" cy="52" r="4.2" fill="#263238"/><circle cx="74.5" cy="50.5" r="1.3" fill="#ffffff"/></g></g>';
  if(p.eyes==="squint")
    pupils += '<path d="M39 47.5Q47 44.5 55 47.5M65 47.5Q73 44.5 81 47.5" fill="none" stroke="#263238" stroke-width="3" stroke-linecap="round"/>';
  return pupils;
}
function coinBrows(kind){
  var paths = {
    up:"M40 35Q47 31 54 35M66 35Q73 31 80 35",
    determined:"M40 34L54 40.5M80 34L66 40.5",
    concentrated:"M40 36L54 39.5M80 36L66 39.5",
    oneUp:"M40 33Q47 29 54 33M66 37.5Q73 34 80 37.5"
  };
  return '<path d="'+(paths[kind]||paths.up)+'" fill="none" stroke="#263238" stroke-width="2.8" stroke-linecap="round"/>';
}
function coinMouth(kind){
  var mouths = {
    smile:'<path d="M50 70Q60 79 70 70" fill="none" stroke="#7a4d05" stroke-width="3.5" stroke-linecap="round"/>',
    grin:'<path d="M47 67Q60 84 73 67Q60 73.5 47 67Z" fill="#7a2e1d"/>'
      + '<ellipse cx="60" cy="74.5" rx="5" ry="3" fill="#ff8a7a"/>',
    open:'<ellipse cx="60" cy="72" rx="8" ry="9.5" fill="#7a2e1d"/>'
      + '<ellipse cx="60" cy="76.5" rx="4.8" ry="3.2" fill="#ff8a7a"/>',
    ooh:'<circle cx="60" cy="72" r="4.6" fill="#7a2e1d"/>',
    tongue:'<path d="M50 69Q60 78 70 69" fill="none" stroke="#7a4d05" stroke-width="3.5" stroke-linecap="round"/>'
      + '<ellipse cx="66.5" cy="74" rx="3.8" ry="5" fill="#ff8a7a" stroke="#d96a5a" stroke-width="1.2" transform="rotate(14 66.5 74)"/>',
    determined:'<path d="M52 74.5Q60 71.5 68 74.5" fill="none" stroke="#7a4d05" stroke-width="3.5" stroke-linecap="round"/>',
    thoughtful:'<path d="M54 74.5Q61 72 68 74.5" fill="none" stroke="#7a4d05" stroke-width="3.5" stroke-linecap="round"/>'
  };
  return '<g class="mouth-base">'+(mouths[kind]||mouths.smile)+'</g>'
    + '<g class="mouth-talk"><ellipse cx="60" cy="72" rx="6.5" ry="7" fill="#7a2e1d"/>'
    + '<ellipse cx="60" cy="75.5" rx="4" ry="2.6" fill="#ff8a7a"/></g>';
}
function coinLegs(kind){
  var shoe = function(cx, cy, rot){
    return '<ellipse cx="'+cx+'" cy="'+cy+'" rx="11" ry="5.5" fill="#0c7a4d"'
      + (rot ? ' transform="rotate('+rot+' '+cx+' '+cy+')"' : '') + '/>';
  };
  if(kind==="planted")
    return '<g class="leg-l"><path d="M46 94L40 106" stroke="#7a4d05" stroke-width="5" stroke-linecap="round"/>' + shoe(36,110) + '</g>'
      + '<g class="leg-r"><path d="M74 94L80 106" stroke="#7a4d05" stroke-width="5" stroke-linecap="round"/>' + shoe(84,110) + '</g>';
  if(kind==="kick")
    return '<g class="leg-l"><path d="M48 94v13" stroke="#7a4d05" stroke-width="5" stroke-linecap="round"/>' + shoe(43,111) + '</g>'
      + '<g class="leg-r"><path d="M72 94Q84 98 83 106" stroke="#7a4d05" stroke-width="5" fill="none" stroke-linecap="round"/>' + shoe(85,109,-18) + '</g>';
  return '<g class="leg-l"><path d="M48 94v13" stroke="#7a4d05" stroke-width="5" stroke-linecap="round"/>' + shoe(43,111) + '</g>'
    + '<g class="leg-r"><path d="M72 94v13" stroke="#7a4d05" stroke-width="5" stroke-linecap="round"/>' + shoe(77,111) + '</g>';
}
function coinSVG(pose){
  var p = POSES[pose] || POSES.wave;
  return '<svg class="coin-svg pose-'+pose+'" viewBox="0 0 120 124" aria-hidden="true" focusable="false">'
    + '<g class="coin-body">'
    + coinLegs(p.legs)
    + (p.propBack || "")
    + '<g class="arm-l"><path d="'+p.armL+'" fill="none" stroke="#c98a0e" stroke-width="6" stroke-linecap="round"/>'
    + hand(p.handL[0], p.handL[1]) + '</g>'
    + '<g class="arm-r"><path d="'+p.armR+'" fill="none" stroke="#c98a0e" stroke-width="6" stroke-linecap="round"/>'
    + hand(p.handR[0], p.handR[1]) + (p.extraArmR || "") + '</g>'
    + '<circle cx="60" cy="56" r="40" fill="#f7c948" stroke="#c98a0e" stroke-width="4"/>'
    + '<circle cx="60" cy="56" r="32" fill="#ffd968" stroke="#e3a81c" stroke-width="2" stroke-dasharray="3 5"/>'
    + '<ellipse cx="43" cy="33" rx="12" ry="6" fill="#ffffff" opacity=".45" transform="rotate(-28 43 33)"/>'
    + '<text x="60" y="29" text-anchor="middle" font-size="11" font-weight="800" fill="#b97d0a" font-family="Manrope,sans-serif">R$</text>'
    + '<circle cx="37" cy="68" r="6" fill="#ff9d76" opacity=".65"/>'
    + '<circle cx="83" cy="68" r="6" fill="#ff9d76" opacity=".65"/>'
    + coinBrows(p.brows)
    + coinEyes(p)
    + '<circle cx="47" cy="52" r="11.5" fill="rgba(255,255,255,.14)" stroke="#263238" stroke-width="3"/>'
    + '<circle cx="73" cy="52" r="11.5" fill="rgba(255,255,255,.14)" stroke="#263238" stroke-width="3"/>'
    + '<path d="M58.5 50Q60 46 61.5 50M35.5 50L24 44M84.5 50L96 44" fill="none" stroke="#263238" stroke-width="3" stroke-linecap="round"/>'
    + coinMouth(p.mouth)
    + (p.bowtie===false ? ""
      : '<polygon points="60,98 43,89 43,107" fill="#0c7a4d"/>'
        + '<polygon points="60,98 77,89 77,107" fill="#0c7a4d"/>'
        + '<circle cx="60" cy="98" r="5" fill="#0a5c3b"/>')
    + (p.propFront || "")
    + '</g></svg>';
}

var TOUR = [
  {view:"overview", target:"header.hero", pose:"wave", title:"Oi! Eu sou o Realzinho",
   text:"Sou a moedinha oficial daqui. Em menos de um minuto te mostro como controlar teu dinheiro neste site. Bora?"},
  {view:"overview", target:".kpis", pose:"present", title:"O mês num relance",
   text:"Aqui tu vê <b>receitas, despesas, saldo do mês</b> e o que ainda tá pendente. Usa as setinhas ali em cima pra passear pelos meses."},
  {view:"overview", target:"#chartCard", pose:"chart", title:"Gráficos que contam a história",
   text:"À esquerda, <b>receitas contra despesas</b> nos últimos 6 meses. À direita, pra onde o dinheiro foi, <b>categoria por categoria</b>."},
  {view:"tx", target:"#txFormCard", pose:"write", title:"Lança receita e despesa aqui",
   text:"Escolhe o tipo, descreve, põe valor, categoria e data. Conta que se repete todo mês? Usa o <b>Repetir</b> que eu crio os próximos meses pra ti."},
  {view:"tx", target:"#txListCard", pose:"search", title:"Acha, edita e faz backup",
   text:"Busca e filtra teus lançamentos, edita no lápis e exclui no X. E o mais importante: <b>Exportar backup</b> guarda tudo num arquivo teu — depois é só <b>Importar</b> pra voltar."},
  {view:"budget", target:"#budgetCard", pose:"guard", title:"Um teto pra cada categoria",
   text:"Define quanto tu quer gastar no máximo por categoria e aperta Enter. A barrinha avisa quando tu chega perto do limite — e grita se estourar."},
  {view:"budget", target:"#goalsCol", pose:"goal", title:"Metas pra guardar de verdade",
   text:"Notebook, curso, reserva de emergência: cria a meta, vai guardando aos poucos e vê a barra andar até bater o alvo."},
  {view:"report", target:"#reportGrid", pose:"analyze", title:"Relatórios sem complicação",
   text:"Taxa de economia, gasto médio por dia, maior despesa e o ranking de categorias. Dá até pra <b>copiar o resumo do mês</b> e colar onde quiser."},
  {view:"overview", target:"header.hero", pose:"celebrate", title:"Prontinho, tu já sabe tudo!",
   text:"Agora apaga os dados de exemplo, lança teus números de verdade e deixa comigo: eu fico aqui no cantinho se precisar rever o tutorial."}
];
var tourStep = 0, tourOpen = false, tourTarget = null;

function clearTourHighlight(){
  if(tourTarget){ tourTarget.classList.remove("tour-highlight"); tourTarget = null; }
}
function goTourStep(i){
  var prevStep = tourStep;
  tourStep = Math.max(0, Math.min(TOUR.length-1, i));
  var step = TOUR[tourStep];
  clearTourHighlight();
  switchView(step.view, true);
  $("tourCoin").innerHTML = coinSVG(step.pose);
  /* ele entra pulando na pose nova (e girando na comemoração final) */
  var coinWrap = $("tourCoin"), copy = $("tourCopy");
  coinWrap.className = "tour-coin"; copy.className = "tour-copy";
  void coinWrap.offsetWidth;
  coinWrap.className = "tour-coin pop" + (tourStep<prevStep ? " pop-back" : "")
    + (step.pose==="celebrate" ? " pop-big" : "");
  copy.className = "tour-copy swap" + (tourStep<prevStep ? " swap-back" : "");
  $("tourTitle").textContent = step.title;
  $("tourText").innerHTML = step.text;
  $("tourCount").textContent = "Passo "+(tourStep+1)+" de "+TOUR.length;
  $("tourDots").innerHTML = TOUR.map(function(_,j){
    return '<i class="'+(j===tourStep?"on":"")+'"></i>';
  }).join("");
  $("tourBack").disabled = tourStep===0;
  $("tourNext").textContent = tourStep===TOUR.length-1 ? "Bora começar!" : "Próximo";
  $("tourSkip").style.display = tourStep===TOUR.length-1 ? "none" : "";
  var card = $("tourCard");
  card.classList.remove("talking");
  void card.offsetWidth;
  card.classList.add("talking");
  /* fala por um instante e depois segura a expressão da pose */
  clearTimeout(card._talkTimer);
  card._talkTimer = setTimeout(function(){ card.classList.remove("talking"); }, 1150);
  var confetti = $("tourConfetti");
  confetti.innerHTML = "";
  if(step.pose==="celebrate"){
    var colors = ["#b8e62e","#f7c948","#0c7a4d","#ff8a7a","#2563eb"];
    var pieces = "";
    for(var k=0;k<28;k++){
      pieces += '<i style="left:'+(Math.random()*96)+'%;background:'+colors[k%colors.length]
        +';animation-delay:'+(Math.random()*0.5)+'s"></i>';
    }
    confetti.innerHTML = pieces;
  }
  var el = document.querySelector(step.target);
  if(el){
    tourTarget = el;
    el.classList.add("tour-highlight");
    setTimeout(function(){
      if(tourOpen && tourTarget===el){
        el.scrollIntoView({block: step.target==="header.hero" ? "start" : "center", behavior:"smooth"});
      }
    }, 70);
  }
}
function startTour(){
  tourOpen = true;
  tourStep = 0;
  $("tourGreet").hidden = true;
  $("tourLauncher").hidden = true;
  $("tourOverlay").hidden = false;
  $("tourCard").hidden = false;
  goTourStep(0);
  $("tourNext").focus();
}
function endTour(finished){
  tourOpen = false;
  clearTourHighlight();
  $("tourOverlay").hidden = true;
  $("tourCard").hidden = true;
  $("tourLauncher").hidden = false;
  if(finished) toast("Tutorial concluído. Bora organizar esse dinheiro!");
}
$("coinBtn").addEventListener("click", startTour);
$("heroTutorial").addEventListener("click", startTour);
$("greetStart").addEventListener("click", startTour);
$("greetLater").addEventListener("click", function(){ $("tourGreet").hidden = true; });
$("tourNext").addEventListener("click", function(){
  if(tourStep===TOUR.length-1) endTour(true); else goTourStep(tourStep+1);
});
$("tourBack").addEventListener("click", function(){ goTourStep(tourStep-1); });
$("tourSkip").addEventListener("click", function(){ endTour(false); });
document.addEventListener("keydown", function(e){
  if(!tourOpen) return;
  if(e.key==="Escape") endTour(false);
  else if(e.key==="ArrowRight") $("tourNext").click();
  else if(e.key==="ArrowLeft" && tourStep>0) goTourStep(tourStep-1);
});
$("launcherCoin").innerHTML = coinSVG("wave");
setTimeout(function(){ if(!tourOpen) $("tourGreet").hidden = false; }, 900);

/* início */
resetForm();
render();
