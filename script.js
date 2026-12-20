// 取得頁面元素
function el(id) {
    return document.getElementById(id);
}
let userName = localStorage.getItem("fridgeName") || "";
let uid = "";
let opened = false;
let foods = {};
let messages = {};
let database;
el("status").textContent = "正在準備冰箱…";

// 登入和改名
function showBoard() {
    el("login").hidden = true;
    el("notes").hidden = false;
    el("rename").hidden = false;
    el("rename").textContent = userName + " · 修改名字";
    el("actions").hidden = false;
    switchView();
}
function switchView() {
    el("outside").hidden = opened;
    el("inside").hidden = !opened;
    el("toggle").textContent = opened ? "關閉冰箱" : "打開冰箱";
    el("add").textContent = opened ? "＋ 新增食物" : "＋ 新增留言";
    drawFoods();
}
if (userName) showBoard();
el("login").onsubmit = function(event) {
    event.preventDefault();
    let name = el("nickname").value.trim();
    if (!name) return alert("請輸入名字");
    userName = name;
    localStorage.setItem("fridgeName", name);
    showBoard();
};
el("rename").onclick = function() {
    el("inside").hidden = el("notes").hidden = el("actions").hidden = el("rename").hidden = true;
    el("outside").hidden = el("login").hidden = el("back").hidden = false;
    el("nickname").value = userName;
    el("nickname").focus();
};
el("back").onclick = showBoard;
el("toggle").onclick = function() {
    opened = !opened;
    switchView();
};

// 新增表單只檢查目前要填寫的欄位
el("add").onclick = function() {
    el("editor").reset();
    el("foodFields").hidden = !opened;
    el("messageFields").hidden = opened;
    el("food").disabled = el("qty").disabled = el("expiry").disabled = !opened;
    el("message").disabled = opened;
    el("heading").textContent = opened ? "新增食物" : "新增留言";
    el("author").textContent = (opened ? "購買者：" : "留言者：") + userName;
    el("save").textContent = opened ? "確認新增" : "發布";
    el("popup").showModal();
};
el("cancel").onclick = function() { el("popup").close(); };
el("editor").onsubmit = async function(event) {
    event.preventDefault();
    let data;
    if (opened) {
        let name = el("food").value.trim();
        let count = Number(el("qty").value);
        let date = el("expiry").value;
        if (!name || !Number.isInteger(count) || count < 1 || !date) return alert("請完整填寫食物資料");
        data = {name:name, buyer:userName, count:count, date:date};
    } else {
        let content = el("message").value.trim();
        if (!content) return alert("請輸入留言");
        data = {author:userName, content:content, color:el("color").value, uid:uid, time:Date.now()};
    }
    el("save").disabled = true;
    try {
        await database.add(opened ? "foods" : "messages", data);
        el("popup").close();
    } catch (error) {
        showError(error);
    }
    el("save").disabled = false;
};
function showError(error) {
    console.error(error);
    alert("操作失敗，請檢查網路及 Firebase 權限。");
}

// 使用文字節點顯示室友輸入的內容
function append(box, tag, text) {
    let item = document.createElement(tag);
    item.textContent = text;
    box.appendChild(item);
    return item;
}
function drawNotes() {
    let board = el("notes");
    board.textContent = "";
    if (!Object.keys(messages).length) append(board,"p","還沒有留言，貼上第一張便利貼吧！");
    for (let key of Object.keys(messages).reverse()) {
        let note = messages[key];
        let card = append(board,"article","");
        card.className = note.color;
        append(card,"b",note.author);
        append(card,"p",note.content);
        let d = new Date(note.time);
        append(card,"small",(d.getMonth()+1) + "/" + d.getDate() + " " + d.toTimeString().slice(0,5));
        if (note.uid === uid) {
            append(card,"button","刪除").onclick = function() {
                database.remove("messages",key).catch(showError);
            };
        }
    }
}

// 用本地年月日計算距離到期的天數
function drawFoods() {
    let shelf = el("inside");
    shelf.textContent = "";
    let now = new Date();
    let today = Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
    if (!Object.keys(foods).length) append(shelf,"section","冰箱裡還沒有食物");
    for (let key in foods) {
        let food = foods[key];
        let row = append(shelf,"section","");
        append(row,"b",food.name);
        append(row,"div","購買者：" + food.buyer + "　剩餘數量：" + food.count);
        let days = (Date.parse(food.date) - today) / 86400000;
        let hint = "";
        if (days < 0) hint = "已過期";
        else if (days === 0) hint = "今天到期";
        else if (days === 1) hint = "明天到期";
        else if (days <= 3) hint = "剩 " + days + " 天";
        let date = append(row,"div","有效期限：" + food.date + " " + hint);
        if (days <= 0) date.className = "late";
        else if (days <= 3) date.className = "soon";
        append(row,"button","－1").onclick = function() {
            database.less(key).catch(showError);
        };
        append(row,"button","刪除").onclick = function() {
            if (confirm("確定要刪除這項食物嗎？")) database.remove("foods",key).catch(showError);
        };
    }
}
setInterval(drawFoods,60000);
el("add").disabled = true;
