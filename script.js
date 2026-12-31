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

function switchView(name){
  Array.prototype.forEach.call(document.querySelectorAll("nav.tabs button"), function(b){
    b.setAttribute("aria-selected", b.getAttribute("data-view")===name ? "true" : "false");
  });
  Array.prototype.forEach.call(document.querySelectorAll("section.view"), function(s){
    s.classList.toggle("active", s.id==="view-"+name);
  });
  window.scrollTo({top:0, behavior:"smooth"});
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

/* início */
resetForm();
render();
