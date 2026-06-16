document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('statsContainer')) loadDashboardStats();
    if (document.getElementById('ordersContainer') && !document.getElementById('productsContainer')) loadOrders();
    if (document.getElementById('productsContainer')) loadProducts();
    if (document.getElementById('inventoryContainer')) loadInventory();
    if (document.getElementById('inventoryLogsContainer')) loadInventoryLogs();
    if (document.getElementById('reservationsContainer')) loadReservations();
    if (document.getElementById('paymentsContainer')) loadPayments();
    if (document.getElementById('receiptsContainer') && !document.getElementById('salesContainer')) loadReceipts();
    if (document.getElementById('salesContainer')) loadSales();
    if (document.getElementById('reportsContainer')) loadReports();
    if (document.getElementById('usersContainer')) loadUsers();
    if (document.getElementById('notificationsContainer')) loadAllNotifications();
    if (document.getElementById('insightsContainer')) loadAiInsights();
    if (document.getElementById('dailyRevenueChart')) loadAnalyticsCharts();

    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', function() {
            document.getElementById('adminSidebar').classList.toggle('show');
        });
    }

    loadNotifications();
});

async function loadDashboardStats() {
    try {
        const stats = await apiCall('/admin/stats');
        if (!stats) return;

        document.getElementById('revenueToday').textContent = 'KES ' + (stats.revenueToday || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2});
        document.getElementById('revenueWeek').textContent = 'KES ' + (stats.revenueThisWeek || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2});
        document.getElementById('revenueMonth').textContent = 'KES ' + (stats.revenueThisMonth || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2});
        document.getElementById('revenueYear').textContent = 'KES ' + (stats.revenueThisYear || 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2});
        document.getElementById('totalOrders').textContent = stats.totalOrders || 0;
        document.getElementById('pendingOrders').textContent = stats.pendingOrders || 0;
        document.getElementById('completedOrders').textContent = stats.completedOrders || 0;
        document.getElementById('activeReservations').textContent = stats.activeReservations || 0;
        document.getElementById('totalCustomers').textContent = stats.totalCustomers || 0;

        const lowStockContainer = document.getElementById('lowStockContainer');
        if (lowStockContainer && stats.lowStockProducts) {
            lowStockContainer.innerHTML = stats.lowStockProducts.map(p =>
                `<div class="d-flex justify-content-between align-items-center mb-2 p-2 bg-dark rounded">
                    <span>${p.name}</span>
                    <span class="text-danger fw-bold">${p.stock_quantity} left</span>
                </div>`
            ).join('') || '<p class="text-muted">All products well stocked</p>';
        }

        const topContainer = document.getElementById('topProductsContainer');
        if (topContainer && stats.topSellingProducts) {
            topContainer.innerHTML = stats.topSellingProducts.map((p, i) =>
                `<div class="d-flex justify-content-between align-items-center mb-2 p-2 bg-dark rounded">
                    <span><span class="text-warning me-2">#${i + 1}</span>${p.name}</span>
                    <span class="text-success">${p.total_sold} sold</span>
                </div>`
            ).join('') || '<p class="text-muted">No sales data yet</p>';
        }

        loadRevenueChart();
        loadOrdersChart();
    } catch (e) {
        console.error('Error loading dashboard stats', e);
    }
}

async function loadRevenueChart() {
    const canvas = document.getElementById('revenueChart');
    if (!canvas) return;
    try {
        const data = await apiCall('/admin/revenue/daily?days=7');
        if (!data) return;
        const labels = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            labels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
        }
        new Chart(canvas, {
            type: 'line',
            data: {
                labels,
                datasets: [{
                    label: 'Revenue (KES)',
                    data: data,
                    borderColor: '#f0b429',
                    backgroundColor: 'rgba(240, 180, 41, 0.1)',
                    fill: true,
                    tension: 0.4,
                    pointBackgroundColor: '#f0b429'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#a0a0b0' } } },
                scales: {
                    x: { ticks: { color: '#a0a0b0' }, grid: { color: '#2a2a3a' } },
                    y: { ticks: { color: '#a0a0b0' }, grid: { color: '#2a2a3a' } }
                }
            }
        });
    } catch (e) { console.error(e); }
}

async function loadOrdersChart() {
    const canvas = document.getElementById('ordersChart');
    if (!canvas) return;
    try {
        const data = await apiCall('/admin/orders/daily?days=7');
        if (!data) return;
        const labels = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            labels.push(d.toLocaleDateString('en-US', { weekday: 'short' }));
        }
        new Chart(canvas, {
            type: 'bar',
            data: {
                labels,
                datasets: [{
                    label: 'Orders',
                    data: data,
                    backgroundColor: '#f0b429',
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#a0a0b0' } } },
                scales: {
                    x: { ticks: { color: '#a0a0b0' }, grid: { color: '#2a2a3a' } },
                    y: { ticks: { color: '#a0a0b0', stepSize: 1 }, grid: { color: '#2a2a3a' } }
                }
            }
        });
    } catch (e) { console.error(e); }
}

async function loadOrders() {
    const container = document.getElementById('ordersContainer');
    if (!container) return;
    try {
        const orders = await apiCall('/admin/orders');
        if (!orders || orders.length === 0) {
            container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No orders found</td></tr>';
            return;
        }
        container.innerHTML = orders.map(order => {
            const statusBadge = `bg-${order.status === 'DELIVERED' ? 'success' : order.status === 'CANCELLED' ? 'danger' : order.status === 'PENDING' ? 'warning' : 'info'}`;
            return `<tr>
                <td>${order.order_number}</td>
                <td>${order.customer ? order.customer.full_name : 'N/A'}</td>
                <td>${order.order_type || 'DINE_IN'}</td>
                <td>KES ${order.total_amount.toFixed(2)}</td>
                <td><span class="badge ${statusBadge}">${order.status}</span></td>
                <td>${new Date(order.created_at).toLocaleString()}</td>
                <td>
                    <button class="btn btn-sm btn-outline-info" onclick="adminViewOrder('${order.order_number}')"><i class="fas fa-eye"></i></button>
                    ${order.status === 'PENDING' ? `<button class="btn btn-sm btn-outline-success" onclick="updateOrderStatus('${order.order_number}', 'ACCEPTED')"><i class="fas fa-check"></i></button>` : ''}
                    ${order.status === 'ACCEPTED' ? `<button class="btn btn-sm btn-outline-warning" onclick="updateOrderStatus('${order.order_number}', 'PREPARING')"><i class="fas fa-fire"></i></button>` : ''}
                    ${order.status === 'PREPARING' ? `<button class="btn btn-sm btn-outline-info" onclick="updateOrderStatus('${order.order_number}', 'READY')"><i class="fas fa-glass-cheers"></i></button>` : ''}
                    ${order.status === 'READY' ? `<button class="btn btn-sm btn-outline-success" onclick="updateOrderStatus('${order.order_number}', 'DELIVERED')"><i class="fas fa-check-double"></i></button>` : ''}
                    ${!['DELIVERED', 'CANCELLED'].includes(order.status) ? `<button class="btn btn-sm btn-outline-danger" onclick="updateOrderStatus('${order.order_number}', 'CANCELLED')"><i class="fas fa-times"></i></button>` : ''}
                </td>
            </tr>`;
        }).join('');
    } catch (e) {
        container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Error loading orders</td></tr>';
    }
}

async function updateOrderStatus(orderNumber, status) {
    const res = await apiCall('/admin/orders/' + orderNumber + '/status?status=' + status, 'PUT');
    if (res && res.success) {
        loadOrders();
        showToast('Order Updated', 'Order ' + orderNumber + ' is now ' + status);
    } else {
        alert(res ? res.message : 'Failed to update order');
    }
}

async function adminViewOrder(orderNumber) {
    const order = await apiCall('/customer/orders/' + orderNumber);
    if (!order) return;
    const items = await apiCall('/customer/orders/' + order.id + '/items');
    const modal = document.getElementById('adminOrderDetail');
    let html = `
        <div class="row mb-3">
            <div class="col-md-6">
                <p><strong>Order:</strong> ${order.order_number}</p>
                <p><strong>Customer:</strong> ${order.customer ? order.customer.full_name : 'N/A'}</p>
                <p><strong>Status:</strong> <span class="badge bg-warning">${order.status}</span></p>
            </div>
            <div class="col-md-6">
                <p><strong>Date:</strong> ${new Date(order.created_at).toLocaleString()}</p>
                <p><strong>Type:</strong> ${order.order_type || 'N/A'}</p>
                <p><strong>Table:</strong> ${order.table_number || 'N/A'}</p>
            </div>
        </div>
        <h6 class="text-warning mb-2">Order Items</h6>
        <table class="table table-dark table-sm">
            <thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>
            <tbody>`;
    let total = 0;
    (items || []).forEach(item => {
        html += `<tr><td>${item.product.name}</td><td>${item.quantity}</td><td>KES ${item.unit_price.toFixed(2)}</td><td>KES ${item.subtotal.toFixed(2)}</td></tr>`;
        total += item.subtotal;
    });
    html += `</tbody></table><h6 class="text-warning">Total: KES ${total.toFixed(2)}</h6>`;
    modal.innerHTML = html;
    new bootstrap.Modal(document.getElementById('orderDetailModal')).show();
}

async function loadProducts() {
    const container = document.getElementById('productsContainer');
    if (!container) return;
    try {
        const products = await apiCall('/admin/products');
        container.innerHTML = products.map(p => `<tr>
            <td><div class="product-img" style="width:40px;height:40px;font-size:1rem;"><i class="fas fa-wine-bottle"></i></div></td>
            <td>${p.name}</td>
            <td>${p.category ? p.category.name : ''}</td>
            <td>KES ${p.price.toFixed(2)}</td>
            <td><span class="${p.stock_quantity <= p.min_stock_level ? 'text-danger' : 'text-success'}">${p.stock_quantity}</span></td>
            <td>${p.is_available ? '<span class="badge bg-success">Available</span>' : '<span class="badge bg-danger">Unavailable</span>'}</td>
            <td>
                <button class="btn btn-sm btn-outline-warning" onclick="editProduct(${p.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-sm btn-outline-danger" onclick="deleteProduct(${p.id})"><i class="fas fa-trash"></i></button>
            </td>
        </tr>`).join('');

        const select = document.getElementById('productCategory');
        if (select) {
            const cats = await apiCall('/public/categories');
            select.innerHTML = cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
        }
    } catch (e) {
        container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Error loading products</td></tr>';
    }
}

function editProduct(id) {
    apiCall('/public/products/' + id).then(product => {
        if (!product) return;
        document.getElementById('editProductId').value = product.id;
        document.getElementById('productName').value = product.name;
        document.getElementById('productCategory').value = product.category ? product.category.id : '';
        document.getElementById('productDescription').value = product.description || '';
        document.getElementById('productPrice').value = product.price;
        document.getElementById('productStock').value = product.stock_quantity;
        document.getElementById('productImage').value = product.image_url || '';
        document.getElementById('productModalTitle').textContent = 'Edit Product';
        new bootstrap.Modal(document.getElementById('productModal')).show();
    });
}

async function saveProduct() {
    const id = document.getElementById('editProductId').value;
    const data = {
        name: document.getElementById('productName').value,
        category: { id: parseInt(document.getElementById('productCategory').value) },
        description: document.getElementById('productDescription').value,
        price: parseFloat(document.getElementById('productPrice').value),
        stockQuantity: parseInt(document.getElementById('productStock').value),
        imageUrl: document.getElementById('productImage').value,
        isAvailable: true
    };

    try {
        let res;
        if (id) {
            res = await apiCall('/admin/products/' + id, 'PUT', data);
        } else {
            res = await apiCall('/admin/products', 'POST', data);
        }
        if (res) {
            bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
            loadProducts();
            showToast('Product Saved', 'Product has been saved successfully');
        }
    } catch (e) {
        alert('Error saving product');
    }
}

async function deleteProduct(id) {
    if (!confirm('Are you sure you want to delete this product?')) return;
    await apiCall('/admin/products/' + id, 'DELETE');
    loadProducts();
}

async function loadInventory() {
    const container = document.getElementById('inventoryContainer');
    if (!container) return;
    try {
        const products = await apiCall('/admin/products');
        container.innerHTML = products.map(p => {
            const status = p.stock_quantity <= p.min_stock_level
                ? '<span class="badge bg-danger">Low Stock</span>'
                : '<span class="badge bg-success">In Stock</span>';
            return `<tr>
                <td>${p.name}</td>
                <td>${p.stock_quantity}</td>
                <td>${p.min_stock_level}</td>
                <td>${status}</td>
                <td>
                    <div class="input-group input-group-sm" style="max-width:150px;">
                        <input type="number" class="form-control bg-dark text-white border-secondary" id="stockQty_${p.id}" value="${p.stock_quantity}" min="0">
                        <button class="btn btn-outline-warning btn-sm" onclick="updateStock(${p.id})"><i class="fas fa-save"></i></button>
                    </div>
                </td>
            </tr>`;
        }).join('');
    } catch (e) {
        container.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Error loading inventory</td></tr>';
    }
}

async function updateStock(productId) {
    const qty = document.getElementById('stockQty_' + productId).value;
    await apiCall('/admin/products/' + productId + '/stock?quantity=' + qty, 'PUT');
    loadInventory();
    loadInventoryLogs();
    showToast('Stock Updated', 'Inventory has been updated');
}

async function loadInventoryLogs() {
    const container = document.getElementById('inventoryLogsContainer');
    if (!container) return;
    try {
        const logs = await apiCall('/admin/logs');
        container.innerHTML = logs.slice(0, 50).map(log =>
            `<tr>
                <td>${log.product_name}</td>
                <td class="${log.quantity_changed > 0 ? 'text-success' : 'text-danger'}">${log.quantity_changed > 0 ? '+' : ''}${log.quantity_changed}</td>
                <td>${log.change_type}</td>
                <td>${new Date(log.created_at).toLocaleString()}</td>
            </tr>`
        ).join('') || '<tr><td colspan="4" class="text-center text-muted">No logs yet</td></tr>';
    } catch (e) {
        container.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Error loading logs</td></tr>';
    }
}

async function loadReservations() {
    const container = document.getElementById('reservationsContainer');
    if (!container) return;
    try {
        const reservations = await apiCall('/admin/reservations');
        container.innerHTML = reservations.map(r => {
            const statusBadge = `bg-${r.status === 'CONFIRMED' ? 'success' : r.status === 'CANCELLED' ? 'danger' : 'warning'}`;
            return `<tr>
                <td>${r.reservation_number}</td>
                <td>${r.customer ? r.customer.full_name : 'N/A'}</td>
                <td>${r.reservation_date}</td>
                <td>${r.reservation_time}</td>
                <td>${r.guest_count}</td>
                <td>${r.section}</td>
                <td>${r.table_number || '-'}</td>
                <td><span class="badge ${statusBadge}">${r.status}</span></td>
                <td>
                    ${r.status === 'PENDING' ? `<button class="btn btn-sm btn-outline-success" onclick="updateResStatus('${r.reservation_number}', 'CONFIRMED')">Confirm</button>` : ''}
                    ${r.status !== 'CANCELLED' ? `<button class="btn btn-sm btn-outline-danger" onclick="updateResStatus('${r.reservation_number}', 'CANCELLED')">Cancel</button>` : ''}
                    <button class="btn btn-sm btn-outline-info" onclick="assignTablePrompt('${r.reservation_number}')">Table</button>
                </td>
            </tr>`;
        }).join('') || '<tr><td colspan="9" class="text-center text-muted">No reservations</td></tr>';
    } catch (e) {
        container.innerHTML = '<tr><td colspan="9" class="text-center text-muted">Error loading reservations</td></tr>';
    }
}

async function updateResStatus(resNumber, status) {
    await apiCall('/admin/reservations/' + resNumber + '/status?status=' + status, 'PUT');
    loadReservations();
}

function assignTablePrompt(resNumber) {
    const table = prompt('Enter table number:');
    if (table) {
        apiCall('/admin/reservations/' + resNumber + '/table?tableNumber=' + table, 'PUT').then(() => loadReservations());
    }
}

async function loadPayments() {
    const container = document.getElementById('paymentsContainer');
    if (!container) return;
    try {
        const payments = await apiCall('/admin/payments');
        container.innerHTML = (payments || []).map(p =>
            `<tr>
                <td>${p.payment_number}</td>
                <td>${p.order_number || ''}</td>
                <td>${p.customer_name || ''}</td>
                <td>KES ${p.amount.toFixed(2)}</td>
                <td>${p.payment_method}</td>
                <td><span class="badge bg-${p.payment_status === 'COMPLETED' ? 'success' : 'warning'}">${p.payment_status}</span></td>
                <td>${new Date(p.created_at).toLocaleString()}</td>
            </tr>`
        ).join('') || '<tr><td colspan="7" class="text-center text-muted">No payments</td></tr>';
    } catch (e) {
        container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Error loading payments</td></tr>';
    }
}

async function loadReceipts() {
    const container = document.getElementById('receiptsContainer');
    if (!container) return;
    try {
        const receipts = await apiCall('/admin/receipts');
        container.innerHTML = receipts.map(r =>
            `<tr>
                <td>${r.receipt_number}</td>
                <td>${r.order_number || ''}</td>
                <td>${r.customer_name || ''}</td>
                <td>KES ${r.total_amount.toFixed(2)}</td>
                <td>${r.payment_method}</td>
                <td><span class="badge bg-success">${r.payment_status}</span></td>
                <td>${new Date(r.created_at).toLocaleDateString()}</td>
                <td>
                    <a href="/api/admin/receipts/${r.receipt_number}/pdf" class="btn btn-sm btn-outline-warning" target="_blank"><i class="fas fa-download"></i></a>
                    <button class="btn btn-sm btn-outline-info" onclick="printReceipt('${r.receipt_number}')"><i class="fas fa-print"></i></button>
                </td>
            </tr>`
        ).join('') || '<tr><td colspan="8" class="text-center text-muted">No receipts</td></tr>';
    } catch (e) {
        container.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Error loading receipts</td></tr>';
    }
}

async function loadSales() {
    const container = document.getElementById('salesContainer');
    if (!container) return;
    try {
        const sales = await apiCall('/admin/payments');
        container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Sales data available in Reports section</td></tr>';
    } catch (e) {
        container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Error loading sales</td></tr>';
    }
}

async function loadReports() {
    const container = document.getElementById('reportsContainer');
    if (!container) return;
    try {
        const reports = await apiCall('/admin/reports');
        container.innerHTML = reports.map(r =>
            `<tr>
                <td>${r.report_number}</td>
                <td>${r.report_date}</td>
                <td>${r.total_sales}</td>
                <td>KES ${(r.total_revenue || 0).toFixed(2)}</td>
                <td>${r.completed_orders}</td>
                <td>${r.cancelled_orders}</td>
                <td>
                    <a href="/api/admin/reports/${r.report_number}/pdf" class="btn btn-sm btn-outline-warning" target="_blank"><i class="fas fa-download"></i></a>
                    <button class="btn btn-sm btn-outline-info" onclick="window.open('/api/admin/reports/${r.report_number}/pdf')"><i class="fas fa-print"></i></button>
                </td>
            </tr>`
        ).join('') || '<tr><td colspan="7" class="text-center text-muted">No reports generated yet</td></tr>';
    } catch (e) {
        container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Error loading reports</td></tr>';
    }
}

async function generateReport() {
    const res = await apiCall('/admin/reports/generate', 'POST');
    if (res) {
        loadReports();
        showToast('Report Generated', 'Daily sales report has been generated');
    }
}

async function loadUsers() {
    const container = document.getElementById('usersContainer');
    if (!container) return;
    try {
        const users = await apiCall('/admin/users');
        container.innerHTML = (users || []).map(u =>
            `<tr>
                <td>${u.full_name}</td>
                <td>${u.email}</td>
                <td>${u.phone}</td>
                <td><span class="badge bg-info">${u.role ? u.role.name : ''}</span></td>
                <td>${u.loyalty_points || 0}</td>
                <td>KES ${(u.total_spent || 0).toFixed(2)}</td>
                <td>${u.is_active ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-danger">Inactive</span>'}</td>
            </tr>`
        ).join('');
    } catch (e) {
        container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Loading users...</td></tr>';
    }
}

async function loadAllNotifications() {
    const container = document.getElementById('notificationsContainer');
    if (!container) return;
    try {
        const notifs = await apiCall('/notifications');
        container.innerHTML = (notifs || []).map(n =>
            `<div class="notification-item ${n.is_read ? '' : 'unread'} d-flex justify-content-between align-items-center" onclick="markNotifRead(${n.id})">
                <div>
                    <small class="text-warning">${n.type}</small>
                    <h6 class="mb-1 text-white">${n.title}</h6>
                    <p class="mb-0 text-muted small">${n.message || ''}</p>
                    <small class="text-muted">${new Date(n.created_at).toLocaleString()}</small>
                </div>
                ${!n.is_read ? '<span class="badge bg-warning">New</span>' : ''}
            </div>`
        ).join('') || '<p class="text-center text-muted py-5">No notifications</p>';
    } catch (e) {
        container.innerHTML = '<p class="text-center text-muted">Error loading notifications</p>';
    }
}

async function loadAiInsights() {
    const container = document.getElementById('insightsContainer');
    if (!container) return;
    try {
        const insights = await apiCall('/admin/ai-insights');
        if (!insights) {
            container.innerHTML = '<div class="col-12 text-center text-muted">Could not load insights</div>';
            return;
        }
        container.innerHTML = `
            <div class="col-md-4">
                <div class="insight-card">
                    <div class="insight-icon"><i class="fas fa-star text-warning"></i></div>
                    <h6 class="text-white mb-3">Best Selling Drinks</h6>
                    <ul>${(insights.bestSellingDrinks || []).map(s => `<li>${s}</li>`).join('') || '<li class="text-muted">No data</li>'}</ul>
                </div>
            </div>
            <div class="col-md-4">
                <div class="insight-card">
                    <div class="insight-icon"><i class="fas fa-exclamation-triangle text-danger"></i></div>
                    <h6 class="text-white mb-3">Low Stock Predictions</h6>
                    <ul>${(insights.lowStockPredictions || []).map(s => `<li>${s}</li>`).join('') || '<li class="text-muted">No predictions</li>'}</ul>
                </div>
            </div>
            <div class="col-md-4">
                <div class="insight-card">
                    <div class="insight-icon"><i class="fas fa-clock text-muted"></i></div>
                    <h6 class="text-white mb-3">Peak Hours</h6>
                    <p class="text-white">${insights.peakHours || 'Analyzing...'}</p>
                </div>
            </div>
            <div class="col-md-6">
                <div class="insight-card">
                    <div class="insight-icon"><i class="fas fa-chart-line text-info"></i></div>
                    <h6 class="text-white mb-3">Revenue Trend</h6>
                    <p class="text-white">${insights.revenueTrend || 'Analyzing...'}</p>
                </div>
            </div>
            <div class="col-md-6">
                <div class="insight-card">
                    <div class="insight-icon"><i class="fas fa-users text-primary"></i></div>
                    <h6 class="text-white mb-3">Customer Behavior</h6>
                    <p class="text-white">${insights.customerBehavior || 'Analyzing...'}</p>
                </div>
            </div>`;
    } catch (e) {
        container.innerHTML = '<div class="col-12 text-center text-muted">Error loading insights</div>';
    }
}

function refreshInsights() {
    loadAiInsights();
}

async function loadAnalyticsCharts() {
    try {
        const dailyRev = await apiCall('/admin/revenue/daily?days=30');
        const monthlyRev = await apiCall('/admin/revenue/monthly?months=12');
        const ordersPerDay = await apiCall('/admin/orders/daily?days=30');
        const topProducts = await apiCall('/admin/orders/top-products');

        const dailyLabels = [];
        for (let i = 29; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            dailyLabels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        }

        if (document.getElementById('dailyRevenueChart') && dailyRev) {
            new Chart(document.getElementById('dailyRevenueChart'), {
                type: 'line',
                data: { labels: dailyLabels, datasets: [{ label: 'Daily Revenue', data: dailyRev, borderColor: '#f0b429', backgroundColor: 'rgba(240,180,41,0.1)', fill: true, tension: 0.4 }] },
                options: { responsive: true, plugins: { legend: { labels: { color: '#a0a0b0' } } }, scales: { x: { ticks: { color: '#a0a0b0' }, grid: { color: '#2a2a3a' } }, y: { ticks: { color: '#a0a0b0' }, grid: { color: '#2a2a3a' } } } }
            });
        }

        const monthLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        if (document.getElementById('monthlyRevenueChart') && monthlyRev) {
            new Chart(document.getElementById('monthlyRevenueChart'), {
                type: 'bar',
                data: { labels: monthLabels, datasets: [{ label: 'Monthly Revenue', data: monthlyRev, backgroundColor: '#f0b429', borderRadius: 4 }] },
                options: { responsive: true, plugins: { legend: { labels: { color: '#a0a0b0' } } }, scales: { x: { ticks: { color: '#a0a0b0' }, grid: { color: '#2a2a3a' } }, y: { ticks: { color: '#a0a0b0' }, grid: { color: '#2a2a3a' } } } }
            });
        }

        if (document.getElementById('ordersPerDayChart') && ordersPerDay) {
            new Chart(document.getElementById('ordersPerDayChart'), {
                type: 'bar',
                data: { labels: dailyLabels, datasets: [{ label: 'Orders', data: ordersPerDay, backgroundColor: '#06b6d4', borderRadius: 4 }] },
                options: { responsive: true, plugins: { legend: { labels: { color: '#a0a0b0' } } }, scales: { x: { ticks: { color: '#a0a0b0' } }, y: { ticks: { color: '#a0a0b0', stepSize: 1 } } } }
            });
        }

        if (document.getElementById('productPerformanceChart') && topProducts) {
            const labels = topProducts.slice(0, 10).map(p => p[1]);
            const data = topProducts.slice(0, 10).map(p => p[2]);
            new Chart(document.getElementById('productPerformanceChart'), {
                type: 'doughnut',
                data: { labels, datasets: [{ data, backgroundColor: ['#f0b429', '#ef4444', '#22c55e', '#3b82f6', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899', '#14b8a6', '#a855f7'] }] },
                options: { responsive: true, plugins: { legend: { position: 'right', labels: { color: '#a0a0b0' } } } }
            });
        }
    } catch (e) {
        console.error('Error loading analytics charts', e);
    }
}

function showToast(title, message) {
    const toastContainer = document.createElement('div');
    toastContainer.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999';
    toastContainer.innerHTML = `
        <div class="toast show align-items-center text-bg-dark border-warning" role="alert">
            <div class="d-flex">
                <div class="toast-body"><strong>${title}</strong><br>${message}</div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>`;
    document.body.appendChild(toastContainer);
    setTimeout(() => toastContainer.remove(), 3000);
}

async function loadNotifications() {
    const countData = await apiCall('/notifications/unread-count');
    if (countData) {
        document.querySelectorAll('#notifCount, #adminNotifCount').forEach(el => {
            if (el) el.textContent = countData.count;
        });
    }
}

async function markNotifRead(id) {
    await apiCall('/notifications/' + id + '/read', 'PUT');
    loadNotifications();
}

async function markAllRead() {
    await apiCall('/notifications/read-all', 'PUT');
    loadNotifications();
}

function printReceipt(receiptNumber) {
    window.open('/api/admin/receipts/' + receiptNumber + '/pdf', '_blank');
}

setInterval(loadNotifications, 30000);
