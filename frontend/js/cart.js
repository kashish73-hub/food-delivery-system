// API Configuration
const API_URL = 'http://localhost:5001/api';
let currentUser = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
    checkAuth();
    loadCart();
    setupEventListeners();
});

// Check authentication
function checkAuth() {
    const token = localStorage.getItem('token');
    const userOrdersLink = document.getElementById('userOrdersLink');
    const adminDashboardLink = document.getElementById('adminDashboardLink');
    const authLinks = document.getElementById('authLinks');

    if (!token) {
        showToast('Please login to view cart', 'warning');
        authLinks.innerHTML = `
            <a class="nav-link" href="index.html">Go to Home</a>
        `;
        if (userOrdersLink) userOrdersLink.style.display = 'none';
        if (adminDashboardLink) adminDashboardLink.style.display = 'none';
        return;
    }

    currentUser = JSON.parse(localStorage.getItem('user') || 'null');
    if (currentUser) {
        authLinks.innerHTML = `
            <span class="nav-link text-white d-inline-block">👋 ${currentUser.name}</span>
            <button class="btn btn-outline-light btn-sm ms-2" onclick="logout()">Logout</button>
        `;
        if (userOrdersLink) userOrdersLink.style.display = 'block';
        if (adminDashboardLink) {
            adminDashboardLink.style.display = currentUser.role === 'admin' ? 'block' : 'none';
        }
    }
}

// Logout
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
}

// Load cart
async function loadCart() {
    const token = localStorage.getItem('token');
    if (!token) {
        document.getElementById('cartItems').innerHTML = `
            <div class="col-12 text-center py-5">
                <i class="fas fa-shopping-cart fa-3x text-muted mb-3"></i>
                <h3>Please login to view your cart</h3>
                <a href="index.html" class="btn btn-danger">Go to Home</a>
            </div>
        `;
        document.getElementById('cartSummary').innerHTML = '';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/cart`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            displayCart(data);
            document.getElementById('cartBadge').textContent = data.count || 0;
        } else {
            showToast('Error loading cart', 'danger');
        }
    } catch (error) {
        console.error('Error loading cart:', error);
        showToast('Error loading cart', 'danger');
    }
}

// Display cart
function displayCart(data) {
    const container = document.getElementById('cartItems');
    const summary = document.getElementById('cartSummary');

    if (!data.items || data.items.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center py-5">
                <i class="fas fa-shopping-cart fa-3x text-muted mb-3"></i>
                <h3 class="fw-bold">Your cart is empty</h3>
                <p class="text-muted">Explore our popular dishes and add them to your cart.</p>
                <a href="index.html#menu" class="btn btn-danger mt-2">Browse Menu</a>
            </div>
        `;
        if (summary) summary.innerHTML = '';
        return;
    }

    container.innerHTML = data.items.map(item => `
        <div class="col-12 cart-item">
            <div class="row align-items-center">
                <div class="col-md-2 col-3">
                    <img src="${item.image || 'https://via.placeholder.com/80x80/dc3545/ffffff?text=' + encodeURIComponent(item.name)}" 
                         class="cart-item-image" alt="${item.name}">
                </div>
                <div class="col-md-4 col-9">
                    <h6 class="fw-bold mb-1">${item.name}</h6>
                    <p class="text-muted small mb-1"><i class="fas fa-store me-1"></i>${item.restaurant_name || 'Restaurant'}</p>
                    ${item.is_veg ?
                        '<span class="badge bg-success-subtle text-success border border-success border-opacity-25">Veg</span>' :
                        '<span class="badge bg-danger-subtle text-danger border border-danger border-opacity-25">Non-Veg</span>'
                    }
                </div>
                <div class="col-md-2 col-4 mt-2 mt-md-0">
                    <span class="price-tag small">₹${parseFloat(item.price).toFixed(2)}</span>
                </div>
                <div class="col-md-2 col-5 mt-2 mt-md-0">
                    <div class="quantity-control">
                        <button onclick="updateQuantity(${item.id}, ${item.quantity - 1})" ${item.quantity <= 1 ? 'disabled' : ''}>
                            <i class="fas fa-minus"></i>
                        </button>
                        <span class="fw-bold">${item.quantity}</span>
                        <button onclick="updateQuantity(${item.id}, ${item.quantity + 1})">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                </div>
                <div class="col-md-2 col-3 text-end mt-2 mt-md-0">
                    <span class="fw-bold d-block mb-1">₹${(parseFloat(item.price) * item.quantity).toFixed(2)}</span>
                    <button class="btn btn-outline-danger btn-sm border-0" onclick="removeFromCart(${item.id})">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    const subtotal = data.total;
    const deliveryFee = subtotal > 500 ? 0 : 40;
    const GST = subtotal * 0.05; // 5% GST
    const packingCharges = 20;
    const grandTotal = subtotal + deliveryFee + GST + packingCharges;

    // Prefill user address in delivery text area if available
    const savedAddress = currentUser ? (currentUser.address || '') : '';

    summary.innerHTML = `
        <div class="card stat-card shadow-sm border-0">
            <div class="card-body p-4">
                <h5 class="fw-bold mb-4"><i class="fas fa-receipt me-2 text-danger"></i>Billing Details</h5>
                <table class="table table-borderless small mb-4">
                    <tr>
                        <td class="text-muted">Item Subtotal</td>
                        <td class="text-end fw-semibold">₹${subtotal.toFixed(2)}</td>
                    </tr>
                    <tr>
                        <td class="text-muted">Delivery Partner Fee</td>
                        <td class="text-end fw-semibold">${deliveryFee === 0 ? '<span class="text-success">FREE</span>' : '₹' + deliveryFee.toFixed(2)}</td>
                    </tr>
                    <tr>
                        <td class="text-muted">Restaurant Packaging Charges</td>
                        <td class="text-end fw-semibold">₹${packingCharges.toFixed(2)}</td>
                    </tr>
                    <tr>
                        <td class="text-muted">Taxes & Charges (5% GST)</td>
                        <td class="text-end fw-semibold">₹${GST.toFixed(2)}</td>
                    </tr>
                    <tr class="border-top">
                        <td class="fw-bold pt-3 text-dark fs-5">To Pay</td>
                        <td class="text-end fw-bold pt-3 text-danger fs-5">₹${grandTotal.toFixed(2)}</td>
                    </tr>
                </table>
                <button class="btn btn-danger btn-lg w-100 py-3 rounded-4" onclick="showOrderModal()">
                    <i class="fas fa-truck me-2"></i>Proceed to Checkout
                </button>
            </div>
        </div>
    `;

    // Populate order modal address
    const addressInput = document.getElementById('deliveryAddress');
    if (addressInput) {
        addressInput.value = savedAddress;
    }
}

// Update quantity
async function updateQuantity(cartId, quantity) {
    if (quantity < 0) return;

    const token = localStorage.getItem('token');
    try {
        const response = await fetch(`${API_URL}/cart/${cartId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ quantity })
        });

        if (response.ok) {
            loadCart();
        } else {
            const error = await response.json();
            showToast(error.message || 'Error updating quantity', 'danger');
        }
    } catch (error) {
        console.error('Error updating quantity:', error);
        showToast('Error updating quantity', 'danger');
    }
}

// Remove from cart
async function removeFromCart(cartId) {
    const token = localStorage.getItem('token');
    try {
        const response = await fetch(`${API_URL}/cart/${cartId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.ok) {
            loadCart();
            showToast('✅ Item removed from cart', 'success');
        } else {
            showToast('Error removing item', 'danger');
        }
    } catch (error) {
        console.error('Error removing item:', error);
        showToast('Error removing item', 'danger');
    }
}

// Show order modal
function showOrderModal() {
    const token = localStorage.getItem('token');
    if (!token) {
        showToast('Please login to place order', 'warning');
        return;
    }
    const modal = new bootstrap.Modal(document.getElementById('orderModal'));
    modal.show();
}

// Setup event listeners
function setupEventListeners() {
    const orderForm = document.getElementById('orderForm');
    if (orderForm) {
        orderForm.addEventListener('submit', placeOrder);
    }
}

// Place order
async function placeOrder(e) {
    e.preventDefault();
    const address = document.getElementById('deliveryAddress').value;
    const payment = document.getElementById('paymentMethod').value;

    if (!address || address.trim() === '') {
        showToast('Please enter delivery address', 'warning');
        return;
    }

    const token = localStorage.getItem('token');
    try {
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ address, payment_method: payment })
        });

        const data = await response.json();

        if (response.ok) {
            showToast('🎉 Order placed successfully!', 'success');
            const modalElement = document.getElementById('orderModal');
            const modal = bootstrap.Modal.getInstance(modalElement);
            if (modal) modal.hide();
            document.getElementById('orderForm').reset();
            
            // Redirect to orders page so user can track it!
            setTimeout(() => {
                window.location.href = 'orders.html';
            }, 1000);
        } else {
            showToast(data.message || 'Error placing order', 'danger');
        }
    } catch (error) {
        console.error('Error placing order:', error);
        showToast('Error placing order', 'danger');
    }
}

// Show toast notification
function showToast(message, type = 'info') {
    const toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) return;

    const toast = document.createElement('div');
    const bgColor = {
        'success': 'bg-success',
        'danger': 'bg-danger',
        'warning': 'bg-warning text-dark',
        'info': 'bg-info text-dark'
    }[type] || 'bg-primary';

    toast.className = `toast align-items-center ${bgColor} border-0 show`;
    toast.role = 'alert';
    toast.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">${message}</div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
    `;
    toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}