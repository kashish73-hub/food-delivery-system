// API Configuration
const API_URL = 'http://localhost:5001/api';

// Global state
let currentUser = null;
let selectedCategory = '';

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
    checkAuth();
    loadCategories();
    loadFeaturedRestaurants();
    loadPopularFoods();
    updateCartBadge();
    setupEventListeners();
});

// Check authentication status
async function checkAuth() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const response = await fetch(`${API_URL}/auth/profile`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            if (response.ok) {
                const data = await response.json();
                currentUser = data.user;
                localStorage.setItem('user', JSON.stringify(currentUser));
                updateAuthUI();
            } else {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                currentUser = null;
                updateAuthUI();
            }
        } catch (error) {
            console.error('Auth check error:', error);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            currentUser = null;
            updateAuthUI();
        }
    }
}

// Update UI based on auth status
function updateAuthUI() {
    const authLinks = document.getElementById('authLinks');
    const userOrdersLink = document.getElementById('userOrdersLink');
    const adminDashboardLink = document.getElementById('adminDashboardLink');

    if (currentUser) {
        authLinks.innerHTML = `
            <span class="nav-link text-white d-inline-block">👋 ${currentUser.name}</span>
            <button class="btn btn-outline-light btn-sm ms-2" onclick="logout()">Logout</button>
        `;
        if (userOrdersLink) userOrdersLink.style.display = 'block';
        if (adminDashboardLink) {
            adminDashboardLink.style.display = currentUser.role === 'admin' ? 'block' : 'none';
        }
    } else {
        authLinks.innerHTML = `
            <a class="nav-link" href="#" data-bs-toggle="modal" data-bs-target="#loginModal">
                <i class="fas fa-user"></i> Login
            </a>
        `;
        if (userOrdersLink) userOrdersLink.style.display = 'none';
        if (adminDashboardLink) adminDashboardLink.style.display = 'none';
    }
}

// Logout
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    currentUser = null;
    updateAuthUI();
    updateCartBadge();
    window.location.reload();
}

// Load Categories
async function loadCategories() {
    try {
        const response = await fetch(`${API_URL}/foods/categories/all`);
        const categories = await response.json();
        const container = document.getElementById('categoryFilterContainer');
        if (!container) return;

        // Keep the "All" chip and append other categories
        container.innerHTML = `
            <div class="category-chip active" id="cat-all" onclick="filterByCategory('', 0)">All Cuisines</div>
            ${categories.map(cat => `
                <div class="category-chip" id="cat-${cat.id}" onclick="filterByCategory('${cat.name}', ${cat.id})">${cat.name}</div>
            `).join('')}
        `;
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Filter foods by Category
function filterByCategory(categoryName, categoryId) {
    selectedCategory = categoryName;

    // Toggle active chip classes
    const chips = document.querySelectorAll('.category-chip');
    chips.forEach(chip => chip.classList.remove('active'));

    if (categoryName === '') {
        document.getElementById('cat-all')?.classList.add('active');
    } else {
        document.getElementById(`cat-${categoryId}`)?.classList.add('active');
    }

    loadPopularFoods();
}

// Load featured restaurants
async function loadFeaturedRestaurants() {
    try {
        const response = await fetch(`${API_URL}/restaurants`);
        const restaurants = await response.json();
        const container = document.getElementById('featuredRestaurants');

        if (!container) return;

        if (restaurants.length === 0) {
            container.innerHTML = '<div class="col-12 text-center py-4 text-muted">No restaurants available</div>';
            return;
        }

        container.innerHTML = restaurants.slice(0, 4).map(restaurant => {
            const stars = Math.floor(restaurant.rating || 0);
            const halfStar = (restaurant.rating || 0) % 1 >= 0.5;
            const emptyStars = 5 - stars - (halfStar ? 1 : 0);
            
            return `
                <div class="col-md-3 col-sm-6 mb-4">
                    <div class="card restaurant-card h-100 position-relative">
                        <img src="${restaurant.image || 'https://via.placeholder.com/300x200/dc3545/ffffff?text=' + encodeURIComponent(restaurant.name)}" 
                             class="card-img-top" alt="${restaurant.name}">
                        <div class="card-body d-flex flex-column">
                            <h5 class="card-title">${restaurant.name}</h5>
                            <div class="rating-stars mb-2">
                                ${'<i class="fas fa-star"></i>'.repeat(stars)}
                                ${halfStar ? '<i class="fas fa-star-half-alt"></i>' : ''}
                                ${'<i class="far fa-star"></i>'.repeat(emptyStars)}
                                <span class="text-muted small ms-1">(${parseFloat(restaurant.rating || 0).toFixed(1)})</span>
                            </div>
                            <p class="card-text small text-muted flex-grow-1">
                                <i class="fas fa-map-marker-alt me-1"></i> ${restaurant.address || 'Various location'}
                            </p>
                            <p class="card-text small mb-3">
                                <span class="badge bg-light text-dark border me-1"><i class="fas fa-clock text-danger me-1"></i>${restaurant.delivery_time || '30-40 min'}</span>
                                <span class="badge bg-light text-dark border"><i class="fas fa-utensils text-warning me-1"></i>${restaurant.cuisine || 'Various'}</span>
                            </p>
                            <button class="btn btn-danger btn-sm w-100 mt-auto" onclick="showRestaurantMenu(${restaurant.id})">
                                View Menu
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading restaurants:', error);
        document.getElementById('featuredRestaurants').innerHTML =
            '<div class="col-12 text-center text-danger">Error loading restaurants</div>';
    }
}

// Load popular foods (with filters)
async function loadPopularFoods() {
    try {
        const searchInput = document.getElementById('foodSearch');
        const query = searchInput ? searchInput.value : '';

        let url = `${API_URL}/foods?1=1`;
        if (selectedCategory) {
            url += `&category=${encodeURIComponent(selectedCategory)}`;
        }
        if (query) {
            url += `&search=${encodeURIComponent(query)}`;
        }

        const response = await fetch(url);
        const foods = await response.json();
        const container = document.getElementById('popularFoods');

        if (!container) return;

        if (foods.length === 0) {
            container.innerHTML = '<div class="col-12 text-center py-5 text-muted">No food items found matching your filters.</div>';
            return;
        }

        // Limit to 8 items if no filters, else show all
        const displayFoods = (selectedCategory || query) ? foods : foods.slice(0, 8);

        container.innerHTML = displayFoods.map(food => `
            <div class="col-md-3 col-sm-6 mb-4">
                <div class="card food-card h-100 position-relative">
                    ${food.is_veg ?
                        '<span class="veg-badge"><i class="fas fa-leaf"></i> Veg</span>' :
                        '<span class="nonveg-badge"><i class="fas fa-drumstick"></i> Non-Veg</span>'
                    }
                    <img src="${food.image || 'https://via.placeholder.com/300x200/dc3545/ffffff?text=' + encodeURIComponent(food.name)}" 
                         class="card-img-top" alt="${food.name}">
                    <div class="card-body d-flex flex-column">
                        <h5 class="card-title">${food.name}</h5>
                        <p class="card-text small text-muted flex-grow-1 mb-2">${food.description || 'No description available.'}</p>
                        <p class="small text-danger fw-semibold mb-2"><i class="fas fa-store"></i> ${food.restaurant_name || 'Restaurant'}</p>
                        <div class="d-flex justify-content-between align-items-center mt-auto pt-2 border-top">
                            <span class="price-tag">₹${parseFloat(food.price).toFixed(2)}</span>
                            <button class="btn btn-add-cart" onclick="addToCart(${food.id})">
                                <i class="fas fa-plus"></i> Add
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading foods:', error);
        document.getElementById('popularFoods').innerHTML =
            '<div class="col-12 text-center text-danger">Error loading foods</div>';
    }
}

// Show restaurant menu
function showRestaurantMenu(restaurantId) {
    window.location.href = `restaurant.html?id=${restaurantId}`;
}

// Add to cart
async function addToCart(foodId) {
    const token = localStorage.getItem('token');
    if (!token) {
        showToast('Please login first', 'warning');
        const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
        loginModal.show();
        return;
    }

    try {
        const response = await fetch(`${API_URL}/cart`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ food_id: foodId, quantity: 1 })
        });

        const data = await response.json();

        if (response.ok) {
            showToast('✅ Item added to cart!', 'success');
            updateCartBadge();
        } else {
            showToast(data.message || 'Failed to add to cart', 'danger');
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        showToast('Error adding to cart', 'danger');
    }
}

// Update cart badge
async function updateCartBadge() {
    const token = localStorage.getItem('token');
    const badge = document.getElementById('cartBadge');
    if (!badge) return;

    if (!token) {
        badge.textContent = '0';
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
            badge.textContent = data.count || 0;
        }
    } catch (error) {
        console.error('Error updating cart badge:', error);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Search input
    const searchInput = document.getElementById('foodSearch');
    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                loadPopularFoods();
            }, 300);
        });
    }

    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            localStorage.setItem('user', JSON.stringify(currentUser));
            updateAuthUI();
            updateCartBadge();
            showToast('✅ Login successful!', 'success');
            
            const modalElement = document.getElementById('loginModal');
            const modal = bootstrap.Modal.getInstance(modalElement);
            if (modal) modal.hide();
            
            document.getElementById('loginForm').reset();
            window.location.reload();
        } else {
            showToast(data.message || 'Login failed', 'danger');
        }
    } catch (error) {
        console.error('Login error:', error);
        showToast('Login failed', 'danger');
    }
}

// Handle register
async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const phone = document.getElementById('regPhone').value;
    const address = document.getElementById('regAddress').value;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email, password, phone, address })
        });

        const data = await response.json();

        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            localStorage.setItem('user', JSON.stringify(currentUser));
            updateAuthUI();
            updateCartBadge();
            showToast('✅ Registration successful!', 'success');
            
            const modalElement = document.getElementById('registerModal');
            const modal = bootstrap.Modal.getInstance(modalElement);
            if (modal) modal.hide();
            
            document.getElementById('registerForm').reset();
            window.location.reload();
        } else {
            showToast(data.message || 'Registration failed', 'danger');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showToast('Registration failed', 'danger');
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