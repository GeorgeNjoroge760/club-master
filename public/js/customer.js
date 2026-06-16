let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let currentProduct = null;

document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('productGrid')) loadProducts();
    if (document.getElementById('cartItems')) renderCart();
    if (document.getElementById('ordersContainer')) loadMyOrders();
    if (document.getElementById('reservationsContainer')) loadMyReservations();
    if (document.getElementById('receiptsContainer')) loadMyReceipts();
    if (document.getElementById('loyaltyHistory')) loadLoyaltyData();
    if (document.getElementById('profileName')) loadProfile();
    if (document.getElementById('recentOrdersTable')) loadRecentOrders();
    if (document.getElementById('totalLoyaltyPoints')) loadLoyaltyData();

    const searchInput = document.getElementById('searchProduct');
    if (searchInput) {
        searchInput.addEventListener('input', filterProducts);
    }
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', filterProducts);
        loadCategories();
    }

    const paymentMethod = document.getElementById('paymentMethod');
    if (paymentMethod) {
        paymentMethod.addEventListener('change', function() {
            document.getElementById('mpesaField').style.display = this.value === 'M-PESA' ? 'block' : 'none';
        });
    }

    const orderType = document.getElementById('orderType');
    if (orderType) {
        orderType.addEventListener('change', function() {
            document.getElementById('tableField').style.display = this.value === 'DINE_IN' ? 'block' : 'none';
        });
    }

    const redeemPoints = document.getElementById('redeemPoints');
    if (redeemPoints) {
        redeemPoints.addEventListener('input', function() {
            const discount = (parseInt(this.value) || 0) * 0.5;
            document.getElementById('discountAmount').textContent = 'Discount: KES ' + discount.toFixed(2);
        });
    }

    updateCartBadge();
});

function loadProducts() {
    apiCall('/public/products').then(data => {
        if (data) {
            renderProducts(data);
        }
    });
}

function loadCategories() {
    apiCall('/public/categories').then(data => {
        if (data) {
            const select = document.getElementById('categoryFilter');
            data.forEach(cat => {
                const opt = document.createElement('option');
                opt.value = cat.id;
                opt.textContent = cat.name;
                select.appendChild(opt);
            });
        }
    });
}

function renderProducts(products) {
    const grid = document.getElementById('productGrid');
    grid.innerHTML = '';
    products.forEach(p => {
        const col = document.createElement('div');
        col.className = 'col-md-3 col-sm-6';
        col.dataset.category = p.category ? p.category.id : '';
        col.dataset.name = p.name.toLowerCase();
        const stockStatus = p.stock_quantity > 0
            ? '<span class="text-success">In Stock</span>'
            : '<span class="text-danger">Out of Stock</span>';
        col.innerHTML = `
            <div class="product-card" onclick="showProductDetail(${p.id})">
                <div class="product-img"><i class="fas fa-wine-bottle"></i></div>
                <h6 class="text-white mb-1">${p.name}</h6>
                <small class="text-muted d-block mb-2">${p.category ? p.category.name : ''}</small>
                <p class="text-warning fw-bold mb-1">KES ${p.price.toFixed(2)}</p>
                <small>${stockStatus}</small>
            </div>`;
        grid.appendChild(col);
    });
}

function filterProducts() {
    const query = (document.getElementById('searchProduct').value || '').toLowerCase();
    const catId = document.getElementById('categoryFilter').value;
    document.querySelectorAll('#productGrid .col-md-3').forEach(card => {
        const name = card.dataset.name;
        const category = card.dataset.category;
        const matchName = !query || name.includes(query);
        const matchCat = !catId || category === catId;
        card.style.display = matchName && matchCat ? '' : 'none';
    });
}

let allProducts = [];
apiCall('/public/products').then(data => { if (data) allProducts = data; });

function showProductDetail(id) {
    const product = allProducts.find(p => p.id === id);
    if (!product) return;
    currentProduct = product;
    document.getElementById('modalProductName').textContent = product.name;
    document.getElementById('modalProductImage').innerHTML = '<i class="fas fa-wine-bottle"></i>';
    document.getElementById('modalProductDesc').textContent = product.description || 'No description';
    document.getElementById('modalProductPrice').textContent = 'KES ' + product.price.toFixed(2);
    document.getElementById('modalProductStock').textContent = product.stock_quantity > 0 ? 'In Stock: ' + product.stock_quantity : 'Out of Stock';
    document.getElementById('modalQuantity').value = 1;
    new bootstrap.Modal(document.getElementById('productModal')).show();
}

function updateModalQty(delta) {
    const input = document.getElementById('modalQuantity');
    let val = parseInt(input.value) + delta;
    if (val < 1) val = 1;
    input.value = val;
}

function addToCartFromModal() {
    if (!currentProduct) return;
    const qty = parseInt(document.getElementById('modalQuantity').value);
    addToCart(currentProduct, qty);
    bootstrap.Modal.getInstance(document.getElementById('productModal')).hide();
}

function addToCart(product, qty) {
    const existing = cart.find(item => item.product.id === product.id);
    if (existing) {
        existing.quantity += qty;
    } else {
        cart.push({ product, quantity: qty });
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
    showToast('Added to cart', product.name + ' x' + qty);
}

function removeFromCart(index) {
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    renderCart();
    updateCartBadge();
}

function updateCartQty(index, delta) {
    cart[index].quantity += delta;
    if (cart[index].quantity < 1) {
        removeFromCart(index);
        return;
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    renderCart();
}

function renderCart() {
    const tbody = document.getElementById('cartItems');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (cart.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Your cart is empty</td></tr>';
        document.getElementById('cartTotalItems').textContent = '0';
        document.getElementById('cartSubtotal').textContent = 'KES 0.00';
        document.getElementById('cartTotal').textContent = 'KES 0.00';
        return;
    }

    let total = 0;
    let items = 0;
    cart.forEach((item, i) => {
        const subtotal = item.product.price * item.quantity;
        total += subtotal;
        items += item.quantity;
        tbody.innerHTML += `
            <tr>
                <td>${item.product.name}</td>
                <td>KES ${item.product.price.toFixed(2)}</td>
                <td>
                    <div class="input-group input-group-sm" style="max-width: 120px;">
                        <button class="btn btn-outline-warning btn-sm" onclick="updateCartQty(${i}, -1)">-</button>
                        <input type="text" class="form-control text-center bg-dark text-white border-secondary" value="${item.quantity}" readonly>
                        <button class="btn btn-outline-warning btn-sm" onclick="updateCartQty(${i}, 1)">+</button>
                    </div>
                </td>
                <td>KES ${subtotal.toFixed(2)}</td>
                <td><button class="btn btn-sm btn-outline-danger" onclick="removeFromCart(${i})"><i class="fas fa-trash"></i></button></td>
            </tr>`;
    });

    document.getElementById('cartTotalItems').textContent = items;
    document.getElementById('cartSubtotal').textContent = 'KES ' + total.toFixed(2);
    document.getElementById('cartTotal').textContent = 'KES ' + total.toFixed(2);
}

function updateCartBadge() {
    const badges = document.querySelectorAll('.cart-badge');
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    badges.forEach(b => b.textContent = count);
}

async function placeOrder() {
    if (cart.length === 0) {
        alert('Your cart is empty');
        return;
    }

    const items = cart.map(item => ({
        productId: item.product.id,
        quantity: item.quantity
    }));

    const orderData = {
        items,
        orderType: document.getElementById('orderType').value,
        tableNumber: document.getElementById('tableNumber').value || '',
        paymentMethod: document.getElementById('paymentMethod').value,
        notes: ''
    };

    try {
        const res = await apiCall('/customer/orders', 'POST', orderData);
        if (res && res.success) {
            cart = [];
            localStorage.setItem('cart', JSON.stringify(cart));
            updateCartBadge();
            alert('Order placed successfully! Order #: ' + res.data.order_number);
            window.location.href = '/my-orders';
        } else {
            alert(res ? res.message : 'Failed to place order');
        }
    } catch (err) {
        alert('Error placing order: ' + err.message);
    }
}

async function loadMyOrders() {
    const container = document.getElementById('ordersContainer');
    if (!container) return;
    try {
        const orders = await apiCall('/customer/orders');
        if (!orders || orders.length === 0) {
            container.innerHTML = '<div class="col-12 text-center text-muted py-5"><i class="fas fa-clipboard-list fa-3x mb-3"></i><p>No orders yet</p></div>';
            return;
        }
        container.innerHTML = '';
        orders.forEach(order => {
            const statusClass = 'status-' + order.status.toLowerCase();
            const col = document.createElement('div');
            col.className = 'col-md-6';
            col.innerHTML = `
                <div class="card dashboard-card mb-3">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-center mb-3">
                            <h6 class="mb-0 text-white">${order.order_number}</h6>
                            <span class="badge bg-${order.status === 'DELIVERED' ? 'success' : order.status === 'CANCELLED' ? 'danger' : 'warning'}">${order.status}</span>
                        </div>
                        <div class="order-tracker mb-3">${getOrderTracker(order.status)}</div>
                        <div class="d-flex justify-content-between text-muted small">
                            <span>Total: <span class="text-warning fw-bold">KES ${order.total_amount.toFixed(2)}</span></span>
                            <span>${new Date(order.created_at).toLocaleString()}</span>
                        </div>
                        <button class="btn btn-sm btn-outline-warning mt-2" onclick="viewOrderDetail('${order.order_number}')">View Details</button>
                    </div>
                </div>`;
            container.appendChild(col);
        });
    } catch (e) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-5">Error loading orders</div>';
    }
}

function getOrderTracker(status) {
    const steps = ['PENDING', 'ACCEPTED', 'PREPARING', 'READY', 'DELIVERED'];
    const currentIdx = steps.indexOf(status);
    const icons = ['fa-clock', 'fa-check', 'fa-fire', 'fa-glass-cheers', 'fa-check-double'];
    return steps.map((step, i) => {
        let cls = '';
        if (i < currentIdx) cls = 'completed';
        else if (i === currentIdx) cls = 'active';
        return `<div class="tracker-step ${cls}">
            <div class="step-icon"><i class="fas ${icons[i]}"></i></div>
            <div class="step-label">${step}</div>
        </div>`;
    }).join('');
}

async function viewOrderDetail(orderNumber) {
    const order = await apiCall('/customer/orders/' + orderNumber);
    if (!order) return;
    const items = await apiCall('/customer/orders/' + order.id + '/items');
    const modal = document.getElementById('orderDetailContent');
    let itemsHtml = '<table class="table table-dark"><thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead><tbody>';
    let total = 0;
    (items || []).forEach(item => {
        itemsHtml += `<tr><td>${item.product.name}</td><td>${item.quantity}</td><td>KES ${item.unit_price.toFixed(2)}</td><td>KES ${item.subtotal.toFixed(2)}</td></tr>`;
        total += item.subtotal;
    });
    itemsHtml += `</tbody></table><h6 class="text-warning">Total: KES ${total.toFixed(2)}</h6>`;

    modal.innerHTML = `
        <p><strong>Order:</strong> ${order.order_number}</p>
        <p><strong>Status:</strong> <span class="badge bg-${order.status === 'DELIVERED' ? 'success' : order.status === 'CANCELLED' ? 'danger' : 'warning'}">${order.status}</span></p>
        <p><strong>Date:</strong> ${new Date(order.created_at).toLocaleString()}</p>
        ${itemsHtml}`;
    new bootstrap.Modal(document.getElementById('orderDetailModal')).show();
}

async function loadRecentOrders() {
    const tbody = document.getElementById('recentOrdersTable');
    if (!tbody) return;
    const orders = await apiCall('/customer/orders');
    if (!orders || orders.length === 0) return;
    tbody.innerHTML = '';
    orders.slice(0, 5).forEach(order => {
        const statusClass = 'status-' + order.status.toLowerCase();
        tbody.innerHTML += `<tr>
            <td>${order.order_number}</td>
            <td>${order.order_type || 'DINE_IN'}</td>
            <td>KES ${order.total_amount.toFixed(2)}</td>
            <td class="${statusClass}">${order.status}</td>
            <td>${new Date(order.created_at).toLocaleDateString()}</td>
        </tr>`;
    });
}

async function loadMyReservations() {
    const container = document.getElementById('reservationsContainer');
    if (!container) return;
    try {
        const reservations = await apiCall('/customer/reservations');
        if (!reservations || reservations.length === 0) {
            container.innerHTML = '<div class="col-12 text-center text-muted py-5"><i class="fas fa-calendar-alt fa-3x mb-3"></i><p>No reservations yet</p></div>';
            return;
        }
        container.innerHTML = '';
        reservations.forEach(r => {
            const col = document.createElement('div');
            col.className = 'col-md-6';
            col.innerHTML = `
                <div class="card dashboard-card mb-3">
                    <div class="card-body">
                        <div class="d-flex justify-content-between">
                            <h6 class="text-white">${r.reservation_number}</h6>
                            <span class="badge bg-${r.status === 'CONFIRMED' ? 'success' : r.status === 'CANCELLED' ? 'danger' : 'warning'}">${r.status}</span>
                        </div>
                        <p class="text-muted mb-1"><i class="fas fa-calendar me-2"></i>${r.reservation_date} at ${r.reservation_time}</p>
                        <p class="text-muted mb-1"><i class="fas fa-users me-2"></i>${r.guest_count} guests - ${r.section}</p>
                        ${r.table_number ? `<p class="text-muted"><i class="fas fa-chair me-2"></i>Table ${r.table_number}</p>` : ''}
                    </div>
                </div>`;
            container.appendChild(col);
        });
    } catch (e) {
        container.innerHTML = '<div class="col-12 text-center text-muted py-5">Error loading reservations</div>';
    }
}

async function createReservation() {
    const data = {
        guestCount: parseInt(document.getElementById('guestCount').value),
        reservationDate: document.getElementById('reservationDate').value,
        reservationTime: document.getElementById('reservationTime').value,
        section: document.getElementById('section').value,
        notes: document.getElementById('notes').value
    };

    const res = await apiCall('/customer/reservations', 'POST', data);
    if (res && res.success) {
        alert('Reservation created successfully!');
        bootstrap.Modal.getInstance(document.getElementById('reservationModal')).hide();
        loadMyReservations();
    } else {
        alert(res ? res.message : 'Failed to create reservation');
    }
}

async function loadMyReceipts() {
    const container = document.getElementById('receiptsContainer');
    if (!container) return;
    try {
        const receipts = await apiCall('/customer/receipts');
        if (!receipts || receipts.length === 0) {
            container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No receipts yet</td></tr>';
            return;
        }
        container.innerHTML = '';
        receipts.forEach(r => {
            container.innerHTML += `<tr>
                <td>${r.receipt_number}</td>
                <td>${r.order ? r.order.order_number : ''}</td>
                <td>KES ${r.total_amount.toFixed(2)}</td>
                <td>${r.payment_method}</td>
                <td><span class="badge bg-success">${r.payment_status}</span></td>
                <td>${new Date(r.created_at).toLocaleDateString()}</td>
                <td>
                    <a href="/api/customer/receipts/${r.receipt_number}/pdf" class="btn btn-sm btn-outline-warning" target="_blank"><i class="fas fa-download"></i></a>
                    <button class="btn btn-sm btn-outline-info" onclick="printReceipt('${r.receipt_number}')"><i class="fas fa-print"></i></button>
                </td>
            </tr>`;
        });
    } catch (e) {
        container.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Error loading receipts</td></tr>';
    }
}

function printReceipt(receiptNumber) {
    window.open('/api/customer/receipts/' + receiptNumber + '/pdf', '_blank');
}

async function loadLoyaltyData() {
    try {
        const profile = await apiCall('/customer/profile');
        if (profile) {
            document.getElementById('totalLoyaltyPoints').textContent = profile.loyalty_points || 0;
            document.getElementById('loyaltyPointsDisplay').textContent = profile.loyalty_points || 0;
            const badge = document.getElementById('userPoints');
            if (badge) badge.textContent = profile.loyalty_points || 0;
        }

        const tbody = document.getElementById('loyaltyHistory');
        if (tbody) {
            const history = await apiCall('/customer/loyalty/history');
            if (history && history.length > 0) {
                tbody.innerHTML = history.map(h => `
                    <tr>
                        <td>${h.type}</td>
                        <td class="${h.type === 'EARNED' ? 'text-success' : 'text-danger'}">${h.type === 'EARNED' ? '+' : '-'}${h.points}</td>
                        <td>${h.description || ''}</td>
                        <td>${new Date(h.created_at).toLocaleDateString()}</td>
                    </tr>
                `).join('');
            } else {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No points history yet</td></tr>';
            }
        }
    } catch (e) {
        console.error('Error loading loyalty data', e);
    }
}

async function redeemPoints() {
    const points = parseInt(document.getElementById('redeemPoints').value);
    if (!points || points < 100) {
        alert('Please enter at least 100 points');
        return;
    }
    const res = await apiCall('/customer/loyalty/redeem', 'POST', { points });
    if (res && res.success) {
        alert(res.message);
        bootstrap.Modal.getInstance(document.getElementById('redeemModal')).hide();
        loadLoyaltyData();
    } else {
        alert(res ? res.message : 'Failed to redeem points');
    }
}

async function loadProfile() {
    const profile = await apiCall('/customer/profile');
    if (profile) {
        document.getElementById('profileName').value = profile.full_name || '';
        document.getElementById('profileEmail').value = profile.email || '';
        document.getElementById('profilePhone').value = profile.phone || '';
    }
}

const profileForm = document.getElementById('profileForm');
if (profileForm) {
    profileForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        const data = {
            fullName: document.getElementById('profileName').value,
            phone: document.getElementById('profilePhone').value
        };
        const res = await apiCall('/customer/profile', 'PUT', data);
        if (res) {
            alert('Profile updated successfully');
        }
    });
}

function showToast(title, message) {
    const toastContainer = document.createElement('div');
    toastContainer.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999';
    toastContainer.innerHTML = `
        <div class="toast show align-items-center text-bg-dark border-warning" role="alert">
            <div class="d-flex">
                <div class="toast-body">
                    <strong>${title}</strong><br>${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>`;
    document.body.appendChild(toastContainer);
    setTimeout(() => toastContainer.remove(), 3000);
}

document.addEventListener('DOMContentLoaded', function() {
    const sidebarToggle = document.getElementById('sidebarToggle');
    if (sidebarToggle) {
        sidebarToggle.addEventListener('click', function() {
            document.getElementById('adminSidebar').classList.toggle('show');
        });
    }
});

async function loadNotifications() {
    const notifs = await apiCall('/notifications');
    const list = document.getElementById('notificationList');
    if (list && notifs) {
        list.innerHTML = notifs.slice(0, 5).map(n =>
            `<div class="notification-item ${n.is_read ? '' : 'unread'}" onclick="markNotifRead(${n.id})">
                <small class="text-muted">${n.type}</small>
                <p class="mb-0 small">${n.title}</p>
                <small class="text-muted">${n.message ? n.message.substring(0, 50) : ''}</small>
            </div>`
        ).join('') || '<p class="text-muted small px-3">No notifications</p>';
    }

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

setInterval(loadNotifications, 30000);
