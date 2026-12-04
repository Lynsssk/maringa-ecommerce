
/* =========================================================
   MARINGÁ E-COMMERCE
   Protótipo demonstrativo - JavaScript
   Armazenamento local: localStorage
   ========================================================= */

const STORAGE = {
    orders: "maringa_orders",
    products: "maringa_products",
    stock: "maringa_ecommerce_stock",
    activities: "maringa_activities"
};

const state = {
    currentUser: "Caio",
    currentPage: "dashboard",
    orders: [],
    products: [],
    ecommerceStock: [],
    activities: []
};

const pageInfo = {
    dashboard: ["Dashboard", "Visão geral da operação"],
    pedidos: ["Pedidos", "Gerenciamento dos pedidos"],
    separacao: ["Separação", "Pedidos aguardando separação"],
    transferencias: ["Transferências", "Controle de transferências"],
    conferencia: ["Conferência", "Conferência dos produtos"],
    expedicao: ["Expedição", "Pedidos prontos para envio"],
    estoque: ["Produtos", "Cadastro de produtos"],
    "estoque-ecommerce": ["Estoque E-commerce", "Localização e controle dos produtos"],
    indicadores: ["Indicadores", "Desempenho da operação"],
    historico: ["Histórico", "Registro das atividades"]
};

const ORDER_STATUSES = [
    "A separar",
    "Transferência",
    "Conferência",
    "Embalagem",
    "Expedição",
    "Enviado"
];

/* =========================================================
   INICIALIZAÇÃO E ARMAZENAMENTO
   ========================================================= */

function loadData() {
    state.orders = JSON.parse(localStorage.getItem(STORAGE.orders) || "[]");
    state.products = JSON.parse(localStorage.getItem(STORAGE.products) || "[]");
    state.ecommerceStock = JSON.parse(localStorage.getItem(STORAGE.stock) || "[]");
    state.activities = JSON.parse(localStorage.getItem(STORAGE.activities) || "[]");

    if (!state.orders.length) {
        state.orders = [
            {
                id: "PED-1001",
                customer: "Cliente demonstrativo",
                code: "10025",
                product: "Filtro de óleo",
                quantity: 2,
                location: "Corredor A / Prateleira 02 / Posição 01",
                status: "A separar",
                sent: true,
                locked: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: "PED-1002",
                customer: "Cliente demonstrativo",
                code: "10026",
                product: "Pastilha de freio",
                quantity: 1,
                location: "Corredor B / Prateleira 01 / Posição 03",
                status: "Conferência",
                sent: true,
                locked: true,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];
    }

    if (!state.ecommerceStock.length) {
        state.ecommerceStock = [
            {
                code: "10025",
                name: "Filtro de óleo",
                street: "A",
                shelf: "02",
                position: "01",
                barcode: "789000000001",
                quantity: 15
            },
            {
                code: "10026",
                name: "Pastilha de freio",
                street: "B",
                shelf: "01",
                position: "03",
                barcode: "789000000002",
                quantity: 8
            }
        ];
    }

    saveAll();
}

function saveAll() {
    localStorage.setItem(STORAGE.orders, JSON.stringify(state.orders));
    localStorage.setItem(STORAGE.products, JSON.stringify(state.products));
    localStorage.setItem(STORAGE.stock, JSON.stringify(state.ecommerceStock));
    localStorage.setItem(STORAGE.activities, JSON.stringify(state.activities));
}

function addActivity(description) {
    state.activities.unshift({
        description,
        date: new Date().toISOString(),
        user: state.currentUser
    });

    state.activities = state.activities.slice(0, 300);
    saveAll();
}

/* =========================================================
   FUNÇÕES AUXILIARES
   ========================================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatDate(date) {
    if (!date) return "-";

    return new Date(date).toLocaleString("pt-BR");
}

function statusClass(status) {
    const classes = {
        "A separar": "pending",
        "Transferência": "progress",
        "Conferência": "progress",
        "Embalagem": "progress",
        "Expedição": "progress",
        "Enviado": "done",
        "Devolvido para correção": "pending"
    };

    return classes[status] || "pending";
}

function statusBadge(status) {
    return `
        <span class="status ${statusClass(status)}">
            ${escapeHTML(status)}
        </span>
    `;
}

function metricCard(title, value, description = "") {
    return `
        <div class="metric-card">
            <span>${escapeHTML(title)}</span>
            <h2>${value}</h2>
            <small>${escapeHTML(description)}</small>
        </div>
    `;
}

function getPageContent() {
    return document.getElementById("page-content");
}

/* =========================================================
   NAVEGAÇÃO
   ========================================================= */

function navigateTo(page) {
    if (!pageInfo[page]) return;

    state.currentPage = page;

    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.page === page
        );
    });

    const title = document.getElementById("page-title");
    const subtitle = document.getElementById("page-subtitle");

    if (title) title.textContent = pageInfo[page][0];
    if (subtitle) subtitle.textContent = pageInfo[page][1];

    renderPage();
}

document.addEventListener("click", event => {
    const nav = event.target.closest("[data-page]");

    if (nav) {
        navigateTo(nav.dataset.page);
        return;
    }

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    switch (action) {
        case "view-order":
            viewOrder(id);
            break;

        case "update-status":
            updateOrderStatus(id);
            break;

        case "send-order":
            sendOrder(id);
            break;

        case "return-order":
            returnOrder(id);
            break;

        case "new-order":
            showOrderForm();
            break;

        case "new-product":
            showProductForm();
            break;

        case "edit-stock":
            editStockProduct(id);
            break;

        case "delete-stock":
            deleteStockProduct(id);
            break;

        case "consolidated-list":
            showConsolidatedList();
            break;

        case "import-stock":
            importStockFile();
            break;

        case "download-template":
            downloadStockTemplate();
            break;
    }
});

/* =========================================================
   DASHBOARD
   ========================================================= */

function renderDashboard() {
    const content = getPageContent();

    const sent = state.orders.filter(order => order.sent);
    const pending = sent.filter(order => order.status === "A separar");
    const inProgress = sent.filter(order =>
        ["Transferência", "Conferência", "Embalagem"].includes(order.status)
    );
    const shipping = sent.filter(order =>
        ["Expedição", "Enviado"].includes(order.status)
    );

    content.innerHTML = `
        <div class="welcome">
            <h2>Bem-vindo ao Maringá E-commerce</h2>
            <p>Acompanhamento demonstrativo da operação.</p>
            <span class="demo-tag">AMBIENTE DE DEMONSTRAÇÃO</span>
        </div>

        <div class="metrics-grid">
            ${metricCard("Pedidos enviados", sent.length, "Total de pedidos")}
            ${metricCard("A separar", pending.length, "Aguardando separação")}
            ${metricCard("Em andamento", inProgress.length, "Transferência, conferência ou embalagem")}
            ${metricCard("Expedição / enviados", shipping.length, "Etapas finais")}
        </div>

        <div class="dashboard-grid">
            <section class="panel">
                <h3>Pedidos recentes</h3>
                ${ordersTable(sent.slice(0, 5))}
            </section>

            <section class="panel">
                <h3>Atividades recentes</h3>
                ${renderActivityList(5)}
            </section>
        </div>
    `;
}

/* =========================================================
   PEDIDOS
   ========================================================= */

function renderOrders() {
    const content = getPageContent();

    content.innerHTML = `
        <div class="panel">
            <div class="panel-heading">
                <h2>Pedidos cadastrados</h2>
                <button class="primary-button" data-action="new-order">
                    Novo pedido
                </button>
            </div>

            <input
                type="search"
                id="order-search"
                class="search-input"
                placeholder="Pesquisar pedido, produto ou código..."
            >

            <div id="orders-table">
                ${ordersTable(state.orders)}
            </div>
        </div>
    `;
}

function ordersTable(orders) {
    if (!orders.length) {
        return `<div class="empty-state">Nenhum pedido encontrado.</div>`;
    }

    return `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Pedido</th>
                        <th>Produto</th>
                        <th>Código</th>
                        <th>Quantidade</th>
                        <th>Situação</th>
                        <th>Ações</th>
                    </tr>
                </thead>
                <tbody>
                    ${orders.map(order => `
                        <tr>
                            <td>${escapeHTML(order.id)}</td>
                            <td>${escapeHTML(order.product)}</td>
                            <td>${escapeHTML(order.code)}</td>
                            <td>${order.quantity}</td>
                            <td>${statusBadge(order.status)}</td>
                            <td>
                                <button class="action-button"
                                    data-action="view-order"
                                    data-id="${escapeHTML(order.id)}">
                                    Detalhes
                                </button>

                                ${order.sent ? `
                                    <button class="action-button"
                                        data-action="update-status"
                                        data-id="${escapeHTML(order.id)}">
                                        Atualizar situação
                                    </button>
                                ` : `
                                    <button class="action-button"
                                        data-action="send-order"
                                        data-id="${escapeHTML(order.id)}">
                                        Enviar
                                    </button>
                                `}
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function showOrderForm() {
    const id = "PED-" + Date.now();

    showModal("Novo pedido", `
        <form id="order-form">
            <label>Nome do cliente</label>
            <input name="customer" required>

            <label>Código do produto</label>
            <input name="code" required>

            <label>Produto</label>
            <input name="product" required>

            <label>Quantidade</label>
            <input name="quantity" type="number" min="1" value="1" required>

            <label>Localização</label>
            <input name="location" placeholder="Corredor / Prateleira / Posição">

            <div class="form-actions">
                <button type="submit" class="primary-button">
                    Salvar rascunho
                </button>
            </div>
        </form>
    `);

    document.getElementById("order-form").addEventListener("submit", event => {
        event.preventDefault();

        const data = new FormData(event.target);

        const order = {
            id,
            customer: data.get("customer").trim(),
            code: data.get("code").trim(),
            product: data.get("product").trim(),
            quantity: Number(data.get("quantity")),
            location: data.get("location").trim(),
            status: "Rascunho",
            sent: false,
            locked: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        state.orders.unshift(order);

        addActivity(`Rascunho ${id} criado.`);
        closeModal();
        renderPage();
    });
}

function viewOrder(id) {
    const order = state.orders.find(item => item.id === id);

    if (!order) return;

    const canEdit = !order.sent && !order.locked;

    showModal(`Pedido ${escapeHTML(order.id)}`, `
        <div class="order-details">
            <p><strong>Cliente:</strong> ${escapeHTML(order.customer)}</p>
            <p><strong>Produto:</strong> ${escapeHTML(order.product)}</p>
            <p><strong>Código:</strong> ${escapeHTML(order.code)}</p>
            <p><strong>Quantidade:</strong> ${order.quantity}</p>
            <p><strong>Localização:</strong> ${escapeHTML(order.location)}</p>
            <p><strong>Situação:</strong> ${statusBadge(order.status)}</p>
            <p><strong>Enviado:</strong> ${order.sent ? "Sim" : "Não"}</p>
            <p><strong>Última atualização:</strong> ${formatDate(order.updatedAt)}</p>
        </div>

        ${canEdit ? `
            <button class="primary-button"
                onclick="editOrder('${escapeHTML(order.id)}')">
                Editar rascunho
            </button>

            <button class="primary-button"
                onclick="sendOrder('${escapeHTML(order.id)}')">
                Enviar para operação
            </button>
        ` : ""}

        ${order.sent ? `
            <button class="action-button"
                onclick="returnOrder('${escapeHTML(order.id)}')">
                Devolver para correção
            </button>
        ` : ""}
    `);
}

function editOrder(id) {
    const order = state.orders.find(item => item.id === id);

    if (!order || order.locked || order.sent) {
        alert("Este pedido está bloqueado para edição.");
        return;
    }

    showModal("Editar pedido", `
        <form id="edit-order-form">
            <label>Cliente</label>
            <input name="customer" value="${escapeHTML(order.customer)}" required>

            <label>Código</label>
            <input name="code" value="${escapeHTML(order.code)}" required>

            <label>Produto</label>
            <input name="product" value="${escapeHTML(order.product)}" required>

            <label>Quantidade</label>
            <input name="quantity" type="number" min="1"
                value="${order.quantity}" required>

            <label>Localização</label>
            <input name="location" value="${escapeHTML(order.location)}">

            <button class="primary-button" type="submit">Salvar alterações</button>
        </form>
    `);

    document.getElementById("edit-order-form").addEventListener("submit", event => {
        event.preventDefault();

        const data = new FormData(event.target);

        order.customer = data.get("customer").trim();
        order.code = data.get("code").trim();
        order.product = data.get("product").trim();
        order.quantity = Number(data.get("quantity"));
        order.location = data.get("location").trim();
        order.updatedAt = new Date().toISOString();

        addActivity(`Rascunho ${id} editado.`);
        closeModal();
        renderPage();
    });
}

function sendOrder(id) {
    const order = state.orders.find(item => item.id === id);

    if (!order || order.sent || order.locked) return;

    if (!confirm(`Enviar o pedido ${id} para a operação?`)) return;

    order.sent = true;
    order.locked = true;
    order.status = "A separar";
    order.updatedAt = new Date().toISOString();

    addActivity(`Pedido ${id} enviado para separação e bloqueado para edição.`);

    closeModal();
    renderPage();
}

function returnOrder(id) {
    const order = state.orders.find(item => item.id === id);

    if (!order || !order.sent) return;

    const reason = prompt("Informe o motivo da devolução para correção:");

    if (!reason || !reason.trim()) {
        alert("É necessário informar o motivo.");
        return;
    }

    order.sent = false;
    order.locked = false;
    order.status = "Devolvido para correção";
    order.returnReason = reason.trim();
    order.updatedAt = new Date().toISOString();

    addActivity(`Pedido ${id} devolvido para correção. Motivo: ${reason.trim()}`);

    closeModal();
    renderPage();
}

/* =========================================================
   ATUALIZAÇÃO MANUAL DA SITUAÇÃO
   ========================================================= */

function updateOrderStatus(id) {
    const order = state.orders.find(item => item.id === id);

    if (!order || !order.sent) {
        alert("Esse pedido ainda não foi enviado para a operação.");
        return;
    }

    const options = ORDER_STATUSES.map((status, index) =>
        `${index + 1} - ${status}${status === order.status ? " (atual)" : ""}`
    ).join("\n");

    const answer = prompt(
        `Pedido ${order.id}\n` +
        `Situação atual: ${order.status}\n\n` +
        `Escolha a nova situação:\n${options}\n\n` +
        `Digite o número:`
    );

    if (answer === null) return;

    const selected = Number(answer);

    if (!Number.isInteger(selected) || selected < 1 || selected > ORDER_STATUSES.length) {
        alert("Opção inválida.");
        return;
    }

    const newStatus = ORDER_STATUSES[selected - 1];

    if (newStatus === order.status) {
        alert("O pedido já está nessa situação.");
        return;
    }

    const previousStatus = order.status;

    order.status = newStatus;
    order.updatedAt = new Date().toISOString();

    addActivity(
        `Pedido ${id}: situação alterada de "${previousStatus}" para "${newStatus}".`
    );

    renderPage();
    alert(`Pedido ${id} atualizado para: ${newStatus}`);
}

/* =========================================================
   LISTA CONSOLIDADA DE SEPARAÇÃO
   ========================================================= */

function getConsolidatedData() {
    const pending = state.orders.filter(order =>
        order.sent && order.status === "A separar"
    );

    const consolidated = {};

    pending.forEach(order => {
        const key = `${order.code}|${order.location || "Não informada"}`;

        if (!consolidated[key]) {
            consolidated[key] = {
                product: order.product,
                code: order.code,
                quantity: 0,
                location: order.location || "Não informada",
                orders: []
            };
        }

        consolidated[key].quantity += Number(order.quantity);
        consolidated[key].orders.push(order.id);
    });

    return Object.values(consolidated).sort((a, b) =>
        a.location.localeCompare(b.location, "pt-BR")
    );
}

function consolidatedText(items) {
    const total = items.reduce((sum, item) => sum + item.quantity, 0);

    return [
        "MARINGÁ E-COMMERCE",
        "LISTA CONSOLIDADA DE SEPARAÇÃO",
        `Gerada em: ${new Date().toLocaleString("pt-BR")}`,
        `Pedidos: ${new Set(items.flatMap(item => item.orders)).size}`,
        `Produtos diferentes: ${items.length}`,
        `Unidades totais: ${total}`,
        "",
        ...items.map((item, index) => [
            `${index + 1}. ${item.product}`,
            `Código: ${item.code}`,
            `Quantidade: ${item.quantity}`,
            `Localização: ${item.location}`,
            `Pedidos: ${item.orders.join(", ")}`,
            "--------------------------------"
        ].join("\n"))
    ].join("\n");
}

function showConsolidatedList() {
    const items = getConsolidatedData();

    if (!items.length) {
        alert("Não existem pedidos aguardando separação.");
        return;
    }

    window.currentConsolidatedItems = items;
    window.currentConsolidatedText = consolidatedText(items);

    const rows = items.map(item => `
        <tr>
            <td>${escapeHTML(item.product)}</td>
            <td>${escapeHTML(item.code)}</td>
            <td>${item.quantity}</td>
            <td>${escapeHTML(item.location)}</td>
            <td>${escapeHTML(item.orders.join(", "))}</td>
        </tr>
    `).join("");

    showModal("Lista consolidada de separação", `
        <p>
            <strong>Pedidos:</strong>
            ${new Set(items.flatMap(item => item.orders)).size}
        </p>

        <p>
            <strong>Produtos diferentes:</strong> ${items.length}
        </p>

        <div class="form-actions">
            <button class="primary-button"
                onclick="copyConsolidatedList()">
                Copiar lista
            </button>

            <button class="action-button"
                onclick="downloadConsolidatedCSV()">
                Baixar CSV / Excel
            </button>

            <button class="action-button"
                onclick="printConsolidatedPDF()">
                Imprimir / Salvar PDF
            </button>

            <button class="action-button"
                onclick="shareConsolidatedList()">
                Compartilhar
            </button>
        </div>

        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Produto</th>
                        <th>Código</th>
                        <th>Quantidade</th>
                        <th>Localização</th>
                        <th>Pedidos</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `);
}

async function copyConsolidatedList() {
    const text = window.currentConsolidatedText || "";

    try {
        await navigator.clipboard.writeText(text);
        alert("Lista copiada! Você já pode colar no WhatsApp.");
    } catch {
        prompt("Copie a lista abaixo:", text);
    }
}

function downloadConsolidatedCSV() {
    const items = window.currentConsolidatedItems || [];

    const rows = [
        ["Produto", "Código", "Quantidade", "Localização", "Pedidos"],
        ...items.map(item => [
            item.product,
            item.code,
            item.quantity,
            item.location,
            item.orders.join(", ")
        ])
    ];

    const csv = "\uFEFF" + rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(";")
    ).join("\n");

    downloadBlob(
        csv,
        "lista-consolidada-separacao.csv",
        "text/csv;charset=utf-8;"
    );
}

function printConsolidatedPDF() {
    const items = window.currentConsolidatedItems || [];

    const rows = items.map(item => `
        <tr>
            <td>${escapeHTML(item.product)}</td>
            <td>${escapeHTML(item.code)}</td>
            <td>${item.quantity}</td>
            <td>${escapeHTML(item.location)}</td>
            <td>${escapeHTML(item.orders.join(", "))}</td>
        </tr>
    `).join("");

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("O navegador bloqueou a janela de impressão. Permita pop-ups.");
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8">
            <title>Lista consolidada de separação</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 25px;
                    color: #222;
                }

                h1 { font-size: 22px; }
                p { font-size: 12px; }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 20px;
                }

                th, td {
                    border: 1px solid #999;
                    padding: 8px;
                    text-align: left;
                    font-size: 12px;
                }

                th { background: #eee; }

                @media print {
                    button { display: none; }
                }
            </style>
        </head>
        <body>
            <h1>MARINGÁ E-COMMERCE</h1>
            <h2>Lista consolidada de separação</h2>
            <p>Gerada em ${new Date().toLocaleString("pt-BR")}</p>

            <table>
                <thead>
                    <tr>
                        <th>Produto</th>
                        <th>Código</th>
                        <th>Quantidade</th>
                        <th>Localização</th>
                        <th>Pedidos</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>

            <script>
                window.onload = () => window.print();
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();
}

async function shareConsolidatedList() {
    const text = window.currentConsolidatedText || "";

    if (navigator.share) {
        try {
            await navigator.share({
                title: "Lista consolidada de separação",
                text
            });
            return;
        } catch (error) {
            if (error.name === "AbortError") return;
        }
    }

    window.open(
        "https://wa.me/?text=" + encodeURIComponent(text),
        "_blank"
    );
}

/* =========================================================
   SEPARAÇÃO
   ========================================================= */

function renderSeparation() {
    const content = getPageContent();

    const orders = state.orders.filter(order =>
        order.sent && order.status === "A separar"
    );

    content.innerHTML = `
        <div class="panel">
            <div class="panel-heading">
                <h2>Pedidos para separar</h2>

                <button class="primary-button"
                    data-action="consolidated-list">
                    Gerar lista consolidada
                </button>
            </div>

            ${ordersTable(orders)}
        </div>
    `;
}

/* =========================================================
   TRANSFERÊNCIAS
   ========================================================= */

function renderTransfers() {
    const content = getPageContent();

    const orders = state.orders.filter(order =>
        order.sent && order.status === "Transferência"
    );

    content.innerHTML = `
        <div class="panel">
            <h2>Pedidos em transferência</h2>
            ${ordersTable(orders)}
        </div>
    `;
}

/* =========================================================
   CONFERÊNCIA
   ========================================================= */

function renderChecking() {
    const content = getPageContent();

    const orders = state.orders.filter(order =>
        order.sent && order.status === "Conferência"
    );

    content.innerHTML = `
        <div class="panel">
            <h2>Pedidos aguardando conferência</h2>
            ${ordersTable(orders)}
        </div>
    `;
}

/* =========================================================
   EXPEDIÇÃO
   ========================================================= */

function renderShipping() {
    const content = getPageContent();

    const orders = state.orders.filter(order =>
        order.sent && ["Embalagem", "Expedição", "Enviado"].includes(order.status)
    );

    content.innerHTML = `
        <div class="panel">
            <h2>Expedição</h2>
            ${ordersTable(orders)}
        </div>
    `;
}

/* =========================================================
   PRODUTOS
   ========================================================= */

function renderProducts() {
    const content = getPageContent();

    content.innerHTML = `
        <div class="panel">
            <div class="panel-heading">
                <h2>Produtos</h2>
                <button class="primary-button" data-action="new-product">
                    Novo produto
                </button>
            </div>

            <input
                id="product-search"
                class="search-input"
                placeholder="Pesquisar produto..."
            >

            <div id="products-table">
                ${productsTable()}
            </div>
        </div>
    `;
}

function productsTable() {
    if (!state.products.length) {
        return `<div class="empty-state">Nenhum produto cadastrado.</div>`;
    }

    return `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Código</th>
                        <th>Produto</th>
                        <th>Categoria</th>
                        <th>Ações</th>
                    </tr>
                </thead>
                <tbody>
                    ${state.products.map(product => `
                        <tr>
                            <td>${escapeHTML(product.code)}</td>
                            <td>${escapeHTML(product.name)}</td>
                            <td>${escapeHTML(product.category || "-")}</td>
                            <td>
                                <button class="action-button"
                                    onclick="deleteProduct('${escapeHTML(product.code)}')">
                                    Excluir
                                </button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function showProductForm() {
    showModal("Novo produto", `
        <form id="product-form">
            <label>Código</label>
            <input name="code" required>

            <label>Nome do produto</label>
            <input name="name" required>

            <label>Categoria</label>
            <input name="category">

            <button type="submit" class="primary-button">
                Cadastrar produto
            </button>
        </form>
    `);

    document.getElementById("product-form").addEventListener("submit", event => {
        event.preventDefault();

        const data = new FormData(event.target);
        const code = data.get("code").trim();

        if (state.products.some(product => product.code === code)) {
            alert("Já existe um produto com esse código.");
            return;
        }

        state.products.push({
            code,
            name: data.get("name").trim(),
            category: data.get("category").trim()
        });

        addActivity(`Produto ${code} cadastrado.`);
        closeModal();
        renderPage();
    });
}

function deleteProduct(code) {
    if (!confirm("Deseja excluir este produto?")) return;

    state.products = state.products.filter(product =>
        product.code !== code
    );

    addActivity(`Produto ${code} excluído.`);
    renderPage();
}

/* =========================================================
   ESTOQUE E-COMMERCE
   ========================================================= */

function renderEcommerceStock() {
    const content = getPageContent();

    const totalUnits = state.ecommerceStock.reduce(
        (sum, product) => sum + Number(product.quantity || 0), 0
    );

    content.innerHTML = `
        <div class="metrics-grid">
            ${metricCard("Produtos cadastrados", state.ecommerceStock.length)}
            ${metricCard("Unidades no estoque", totalUnits)}
        </div>

        <div class="panel">
            <div class="panel-heading">
                <h2>Estoque E-commerce</h2>

                <div class="form-actions">
                    <button class="action-button"
                        data-action="download-template">
                        Baixar modelo CSV
                    </button>

                    <button class="action-button"
                        data-action="import-stock">
                        Importar arquivo
                    </button>
                </div>
            </div>

            <div class="form-actions">
                <button class="primary-button"
                    onclick="showStockForm()">
                    Cadastrar produto
                </button>

                <button class="action-button"
                    onclick="showPasteImport()">
                    Copiar e colar dados
                </button>
            </div>

            <input
                id="stock-search"
                class="search-input"
                placeholder="Pesquisar por código, nome, código de barras ou localização..."
            >

            <div id="stock-table">
                ${stockTable()}
            </div>

            <input
                type="file"
                id="stock-file"
                accept=".csv,.xlsx,.xls"
                hidden
            >
        </div>
    `;
}

function stockTable() {
    if (!state.ecommerceStock.length) {
        return `<div class="empty-state">Nenhum produto no estoque E-commerce.</div>`;
    }

    return `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Código</th>
                        <th>Produto</th>
                        <th>Corredor</th>
                        <th>Prateleira</th>
                        <th>Posição</th>
                        <th>Código de barras</th>
                        <th>Quantidade</th>
                        <th>Ações</th>
                    </tr>
                </thead>
                <tbody>
                    ${state.ecommerceStock.map(product => `
                        <tr>
                            <td>${escapeHTML(product.code)}</td>
                            <td>${escapeHTML(product.name)}</td>
                            <td>${escapeHTML(product.street)}</td>
                            <td>${escapeHTML(product.shelf)}</td>
                            <td>${escapeHTML(product.position)}</td>
                            <td>${escapeHTML(product.barcode)}</td>
                            <td>${Number(product.quantity)}</td>
                            <td>
                                <button class="action-button"
                                    data-action="edit-stock"
                                    data-id="${escapeHTML(product.code)}">
                                    Editar
                                </button>

                                <button class="action-button"
                                    data-action="delete-stock"
                                    data-id="${escapeHTML(product.code)}">
                                    Excluir
                                </button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function showStockForm(product = null) {
    const editing = Boolean(product);

    showModal(editing ? "Editar produto" : "Cadastrar produto", `
        <form id="stock-form">
            <label>Código</label>
            <input name="code" value="${escapeHTML(product?.code || "")}"
                ${editing ? "readonly" : ""} required>

            <label>Nome do produto</label>
            <input name="name" value="${escapeHTML(product?.name || "")}" required>

            <label>Corredor</label>
            <input name="street" value="${escapeHTML(product?.street || "")}">

            <label>Prateleira</label>
            <input name="shelf" value="${escapeHTML(product?.shelf || "")}">

            <label>Posição</label>
            <input name="position" value="${escapeHTML(product?.position || "")}">

            <label>Código de barras</label>
            <input name="barcode" value="${escapeHTML(product?.barcode || "")}">

            <label>Quantidade</label>
            <input name="quantity" type="number" min="0"
                value="${product ? Number(product.quantity) : 0}" required>

            <button class="primary-button" type="submit">
                ${editing ? "Salvar alterações" : "Cadastrar produto"}
            </button>
        </form>
    `);

    document.getElementById("stock-form").addEventListener("submit", event => {
        event.preventDefault();

        const data = new FormData(event.target);

        const item = {
            code: data.get("code").trim(),
            name: data.get("name").trim(),
            street: data.get("street").trim(),
            shelf: data.get("shelf").trim(),
            position: data.get("position").trim(),
            barcode: data.get("barcode").trim(),
            quantity: Number(data.get("quantity"))
        };

        if (!editing && state.ecommerceStock.some(p => p.code === item.code)) {
            alert("Já existe um produto com esse código.");
            return;
        }

        if (editing) {
            const index = state.ecommerceStock.findIndex(p =>
                p.code === product.code
            );

            state.ecommerceStock[index] = item;
            addActivity(`Produto ${item.code} atualizado no estoque E-commerce.`);
        } else {
            state.ecommerceStock.push(item);
            addActivity(`Produto ${item.code} cadastrado no estoque E-commerce.`);
        }

        closeModal();
        renderPage();
    });
}

function editStockProduct(code) {
    const product = state.ecommerceStock.find(item => item.code === code);

    if (product) showStockForm(product);
}

function deleteStockProduct(code) {
    if (!confirm(`Excluir o produto ${code} do estoque E-commerce?`)) return;

    state.ecommerceStock = state.ecommerceStock.filter(item =>
        item.code !== code
    );

    addActivity(`Produto ${code} removido do estoque E-commerce.`);
    renderPage();
}

/* =========================================================
   IMPORTAÇÃO DE ESTOQUE
   ========================================================= */

function downloadStockTemplate() {
    const csv = "\uFEFFcode;name;street;shelf;position;barcode;quantity\n" +
        "10025;Filtro de óleo;A;02;01;789000000001;15\n";

    downloadBlob(
        csv,
        "modelo-estoque-ecommerce.csv",
        "text/csv;charset=utf-8;"
    );
}

function importStockFile() {
    const input = document.getElementById("stock-file");

    if (!input) {
        alert("Campo de arquivo não encontrado.");
        return;
    }

    input.click();

    input.onchange = async () => {
        const file = input.files[0];

        if (!file) return;

        try {
            const extension = file.name.split(".").pop().toLowerCase();

            if (["xlsx", "xls"].includes(extension)) {
                if (!window.XLSX) {
                    alert("Biblioteca Excel não carregada. Verifique a conexão e o script XLSX no index.html.");
                    return;
                }

                const buffer = await file.arrayBuffer();
                const workbook = XLSX.read(buffer, { type: "array" });
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });

                importStockRows(rows);
            } else {
                const text = await file.text();
                importStockText(text);
            }

        } catch (error) {
            console.error(error);
            alert("Não foi possível importar o arquivo.");
        }

        input.value = "";
    };
}

function normalizeHeader(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[\s_-]+/g, "");
}

function getValue(row, aliases) {
    const entries = Object.entries(row);

    for (const [key, value] of entries) {
        if (aliases.includes(normalizeHeader(key))) {
            return value;
        }
    }

    return "";
}

function importStockRows(rows) {
    let imported = 0;

    rows.forEach(row => {
        const item = {
            code: String(getValue(row, ["code", "codigo", "codigoproduto"])).trim(),
            name: String(getValue(row, ["name", "nome", "produto", "descricao"])).trim(),
            street: String(getValue(row, ["street", "corredor", "rua"])).trim(),
            shelf: String(getValue(row, ["shelf", "prateleira"])).trim(),
            position: String(getValue(row, ["position", "posicao"])).trim(),
            barcode: String(getValue(row, ["barcode", "codigodebarras", "ean"])).trim(),
            quantity: Number(
                String(getValue(row, ["quantity", "quantidade", "estoque"]))
                    .replace(",", ".")
            ) || 0
        };

        if (!item.code || !item.name) return;

        const existing = state.ecommerceStock.findIndex(product =>
            product.code === item.code
        );

        if (existing >= 0) {
            state.ecommerceStock[existing] = item;
        } else {
            state.ecommerceStock.push(item);
        }

        imported++;
    });

    addActivity(`${imported} produtos importados/atualizados no estoque E-commerce.`);
    renderPage();

    alert(`${imported} produtos importados ou atualizados.`);
}

function importStockText(text) {
    const lines = text.trim().split(/\r?\n/);

    if (lines.length < 2) {
        alert("Não foram encontrados dados suficientes.");
        return;
    }

    const firstLine = lines[0];

    const delimiter = firstLine.includes("\t")
        ? "\t"
        : firstLine.includes(";")
            ? ";"
            : ",";

    const headers = firstLine.split(delimiter).map(normalizeHeader);

    const rows = lines.slice(1).map(line => {
        const values = line.split(delimiter);
        const row = {};

        headers.forEach((header, index) => {
            row[header] = values[index] || "";
        });

        return row;
    });

    importStockRows(rows);
}

function showPasteImport() {
    showModal("Importar dados por copiar e colar", `
        <p>
            Cole os dados com as colunas:
            code, name, street, shelf, position, barcode, quantity.
        </p>

        <textarea id="paste-stock-data"
            rows="10"
            placeholder="code;name;street;shelf;position;barcode;quantity"></textarea>

        <button class="primary-button"
            onclick="processPastedStock()">
            Importar dados
        </button>
    `);
}

function processPastedStock() {
    const textarea = document.getElementById("paste-stock-data");

    if (!textarea || !textarea.value.trim()) {
        alert("Cole os dados antes de importar.");
        return;
    }

    const text = textarea.value;

    closeModal();
    importStockText(text);
}

/* =========================================================
   INDICADORES
   ========================================================= */

function renderIndicators() {
    const content = getPageContent();

    const sent = state.orders.filter(order => order.sent);

    const counts = ORDER_STATUSES.map(status => ({
        status,
        quantity: sent.filter(order => order.status === status).length
    }));

    content.innerHTML = `
        <div class="metrics-grid">
            ${metricCard("Total de pedidos", sent.length)}
            ${metricCard("Pedidos concluídos",
                sent.filter(order => order.status === "Enviado").length)}
            ${metricCard("Aguardando separação",
                sent.filter(order => order.status === "A separar").length)}
            ${metricCard("Produtos no estoque",
                state.ecommerceStock.length)}
        </div>

        <div class="panel">
            <h2>Pedidos por situação</h2>

            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Situação</th>
                            <th>Quantidade</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${counts.map(item => `
                            <tr>
                                <td>${escapeHTML(item.status)}</td>
                                <td>${item.quantity}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

/* =========================================================
   HISTÓRICO
   ========================================================= */

function renderActivityList(limit = 100) {
    if (!state.activities.length) {
        return `<div class="empty-state">Nenhuma atividade registrada.</div>`;
    }

    return `
        <div class="activity-list">
            ${state.activities.slice(0, limit).map(activity => `
                <div class="activity-item">
                    <strong>${escapeHTML(activity.description)}</strong>
                    <small>
                        ${formatDate(activity.date)}
                        · ${escapeHTML(activity.user)}
                    </small>
                </div>
            `).join("")}
        </div>
    `;
}

function renderHistory() {
    getPageContent().innerHTML = `
        <div class="panel">
            <h2>Histórico de atividades</h2>
            ${renderActivityList()}
        </div>
    `;
}

/* =========================================================
   MODAIS
   ========================================================= */

function showModal(title, content) {
    closeModal();

    const modal = document.createElement("div");

    modal.id = "app-modal";
    modal.className = "modal-overlay";

    modal.innerHTML = `
        <div class="modal">
            <div class="panel-heading">
                <h3>${escapeHTML(title)}</h3>

                <button class="action-button" onclick="closeModal()">
                    Fechar
                </button>
            </div>

            <div class="modal-content">
                ${content}
            </div>
        </div>
    `;

    document.body.appendChild(modal);
}

function closeModal() {
    const modal = document.getElementById("app-modal");

    if (modal) modal.remove();
}

/* =========================================================
   DOWNLOAD DE ARQUIVOS
   ========================================================= */

function downloadBlob(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
}

/* =========================================================
   PESQUISA
   ========================================================= */

document.addEventListener("input", event => {
    if (event.target.id === "order-search") {
        const term = event.target.value.toLowerCase();

        const filtered = state.orders.filter(order =>
            [
                order.id,
                order.product,
                order.code,
                order.customer,
                order.status
            ].join(" ").toLowerCase().includes(term)
        );

        const table = document.getElementById("orders-table");

        if (table) table.innerHTML = ordersTable(filtered);
    }

    if (event.target.id === "product-search") {
        const term = event.target.value.toLowerCase();

        const filtered = state.products.filter(product =>
            `${product.code} ${product.name} ${product.category || ""}`
                .toLowerCase().includes(term)
        );

        const table = document.getElementById("products-table");

        if (table) {
            table.innerHTML = productsTableFrom(filtered);
        }
    }

    if (event.target.id === "stock-search") {
        const term = event.target.value.toLowerCase();

        const filtered = state.ecommerceStock.filter(product =>
            [
                product.code,
                product.name,
                product.street,
                product.shelf,
                product.position,
                product.barcode
            ].join(" ").toLowerCase().includes(term)
        );

        const table = document.getElementById("stock-table");

        if (table) table.innerHTML = stockTableFrom(filtered);
    }
});

function productsTableFrom(products) {
    if (!products.length) {
        return `<div class="empty-state">Nenhum produto encontrado.</div>`;
    }

    return `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Código</th>
                        <th>Produto</th>
                        <th>Categoria</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map(product => `
                        <tr>
                            <td>${escapeHTML(product.code)}</td>
                            <td>${escapeHTML(product.name)}</td>
                            <td>${escapeHTML(product.category || "-")}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function stockTableFrom(products) {
    if (!products.length) {
        return `<div class="empty-state">Nenhum produto encontrado.</div>`;
    }

    return `
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Código</th>
                        <th>Produto</th>
                        <th>Corredor</th>
                        <th>Prateleira</th>
                        <th>Posição</th>
                        <th>Código de barras</th>
                        <th>Quantidade</th>
                        <th>Ações</th>
                    </tr>
                </thead>
                <tbody>
                    ${products.map(product => `
                        <tr>
                            <td>${escapeHTML(product.code)}</td>
                            <td>${escapeHTML(product.name)}</td>
                            <td>${escapeHTML(product.street)}</td>
                            <td>${escapeHTML(product.shelf)}</td>
                            <td>${escapeHTML(product.position)}</td>
                            <td>${escapeHTML(product.barcode)}</td>
                            <td>${Number(product.quantity)}</td>
                            <td>
                                <button class="action-button"
                                    data-action="edit-stock"
                                    data-id="${escapeHTML(product.code)}">
                                    Editar
                                </button>

                                <button class="action-button"
                                    data-action="delete-stock"
                                    data-id="${escapeHTML(product.code)}">
                                    Excluir
                                </button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

/* =========================================================
   RENDERIZAÇÃO DAS PÁGINAS
   ========================================================= */

function renderPage() {
    const content = getPageContent();

    if (!content) {
        console.error("Elemento #page-content não encontrado no index.html.");
        return;
    }

    switch (state.currentPage) {
        case "dashboard":
            renderDashboard();
            break;

        case "pedidos":
            renderOrders();
            break;

        case "separacao":
            renderSeparation();
            break;

        case "transferencias":
            renderTransfers();
            break;

        case "conferencia":
            renderChecking();
            break;

        case "expedicao":
            renderShipping();
            break;

        case "estoque":
            renderProducts();
            break;

        case "estoque-ecommerce":
            renderEcommerceStock();
            break;

        case "indicadores":
            renderIndicators();
            break;

        case "historico":
            renderHistory();
            break;

        default:
            renderDashboard();
    }
}

/* =========================================================
   INICIALIZAÇÃO FINAL
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    loadData();

    const navItems = document.querySelectorAll(".nav-item");

    navItems.forEach(item => {
        item.addEventListener("click", () => {
            navigateTo(item.dataset.page);
        });
    });

    navigateTo("dashboard");
});
